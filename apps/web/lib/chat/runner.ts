import { createHash } from 'node:crypto';
import Anthropic from '@anthropic-ai/sdk';
import type {
  ContentBlockParam,
  Message,
  MessageCreateParamsNonStreaming,
  MessageParam,
  ToolResultBlockParam,
} from '@anthropic-ai/sdk/resources/messages';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  EnvSchema,
  MandateSchema,
  PROPOSAL_PARAMS,
  ProposalInput,
  readSnapshot,
  getClient,
  StrategyParamsSchema,
  DEFAULT_PARAMS,
  type Mandate,
  type StrategyParams,
} from '@bathom/shared';
import { parseAbi, type Address } from 'viem';
import { z } from 'zod';
import { requireOperator, sessionToken, Unauthorized } from '../auth';
import { must } from '../supabase';
import { SYSTEM_PROMPT } from './prompt';
import { proposeChange, type ProposeResult } from './propose';
import { TOKEN_RESERVE, type createLimiter } from './ratelimit';
import { TOOLS } from './tools';

export const UNAVAILABLE = 'Chat is unavailable. Controls still work.';
const MODEL = 'claude-haiku-5-5'; // D29: ~40x cheaper than Opus at the same eval bar
// Caps from PRD 11.3.
const MAX_TOOL_CALLS = 4;
const MAX_OUTPUT_TOKENS = 800;
const HISTORY_MESSAGES = 12; // last 6 turns
const TURN_TIMEOUT_MS = 12_000; // full reply with propose_change, p95 budget
const TOOL_RESULT_CHARS = 4_000; // keeps input under the 6,000-token cap
const PROPOSAL_TTL_MS = 30 * 60_000;

export type Readers = {
  position: () => Promise<unknown>;
  pnl: (window: '1h' | '24h' | 'all') => Promise<unknown>;
  mandate: () => Promise<Mandate>;
  strategy: () => Promise<StrategyParams>;
  actions: (limit: number) => Promise<unknown>;
  hourReport: (hourStart: string) => Promise<unknown>;
  market: () => Promise<unknown>;
};
type Llm = {
  messages: {
    create(
      body: MessageCreateParamsNonStreaming,
      opts?: { signal?: AbortSignal },
    ): Promise<Message>;
  };
};
export type RunDeps = {
  anthropic: Llm;
  db: SupabaseClient;
  readers: Readers;
  now: () => number;
  session: string;
  timeoutMs?: number;
};
export type ChatMessage = { role: 'user' | 'assistant'; content: string };
export type ChatResult = {
  reply: string;
  proposals: ({ proposalId: number } & ProposeResult)[];
  tokens_in: number;
  tokens_out: number;
};

const none = z.strictObject({});
const ReadInputs = {
  get_position: none,
  get_pnl: z.strictObject({ window: z.enum(['1h', '24h', 'all']) }),
  get_mandate: none,
  get_recent_actions: z.strictObject({ limit: z.number().int().min(1).max(20) }),
  get_hour_report: z.strictObject({ hour_start: z.iso.datetime() }),
  get_market: none,
} as const;
type ReadName = keyof typeof ReadInputs;

const text = (m: Message) =>
  m.content
    .map((b) => (b.type === 'text' ? b.text : ''))
    .join('')
    .trim();

const schemaFor = (name: string) =>
  name === 'propose_change' ? ProposalInput : ReadInputs[name as ReadName];

export async function runChat(messages: ChatMessage[], deps: RunDeps): Promise<ChatResult> {
  const { anthropic, db, readers, now, session } = deps;
  const started = now();
  const signal = AbortSignal.timeout(deps.timeoutMs ?? TURN_TIMEOUT_MS);
  const history: MessageParam[] = messages.slice(-HISTORY_MESSAGES);
  const proposals: ChatResult['proposals'] = [];
  const toolCalls: { name: string; input: unknown }[] = [];
  let tokensIn = 0;
  let tokensOut = 0;
  let invalid = 0;
  let reply: string;

  // The only writer of proposals: every row comes out of proposeChange.
  const propose = async (input: ProposalInput) => {
    const [mandate, current] = await Promise.all([readers.mandate(), readers.strategy()]);
    const r = proposeChange(input, mandate, current);
    if (r.kind === 'refused') return r;
    const row = must(
      await db
        .from('proposals')
        .insert({
          param: r.param,
          current: String(r.current),
          proposed: String(r.proposed),
          clamped: r.kind === 'strategy' && r.clamped,
          kind: r.kind === 'needs_owner_signature' ? 'mandate' : 'strategy',
          status: 'pending',
        })
        .select('id')
        .single(),
    ) as { id: number };
    proposals.push({ proposalId: row.id, ...r });
    return { proposalId: row.id, ...r };
  };

  const run = (name: string, input: unknown): Promise<unknown> => {
    if (name === 'propose_change') return propose(input as ProposalInput);
    const i = input as { window: '1h' | '24h' | 'all'; limit: number; hour_start: string };
    return {
      get_position: () => readers.position(),
      get_pnl: () => readers.pnl(i.window),
      // Dollars, not 6-decimal integers: a model read 250000000 as $250M.
      get_mandate: () =>
        readers.mandate().then((m) => ({
          ...m,
          maxNotionalUsd: Number(m.maxNotionalUsd) / 1e6,
          maxSwapUsd: Number(m.maxSwapUsd) / 1e6,
        })),
      get_recent_actions: () => readers.actions(i.limit),
      get_hour_report: () => readers.hourReport(i.hour_start),
      get_market: () => readers.market(),
    }[name as ReadName]();
  };

  for (;;) {
    let res: Message;
    try {
      res = await anthropic.messages.create(
        {
          model: MODEL,
          max_tokens: MAX_OUTPUT_TOKENS,
          // Thinking counts toward max_tokens; low effort keeps it from eating the reply.
          output_config: { effort: 'low' },
          system: SYSTEM_PROMPT,
          tools: TOOLS,
          messages: history,
          ...(toolCalls.length >= MAX_TOOL_CALLS && { tool_choice: { type: 'none' as const } }),
        },
        { signal },
      );
    } catch {
      reply = UNAVAILABLE; // API error or timeout: the controls do not depend on chat
      break;
    }
    tokensIn += res.usage.input_tokens;
    tokensOut += res.usage.output_tokens;
    const uses = res.content.filter((b) => b.type === 'tool_use');
    if (res.stop_reason !== 'tool_use' || toolCalls.length >= MAX_TOOL_CALLS || !uses.length) {
      reply = text(res) || 'I have no answer for that.';
      break;
    }
    history.push({ role: 'assistant', content: res.content as ContentBlockParam[] });
    const results: ToolResultBlockParam[] = [];
    for (const u of uses) {
      const err = (content: string): ToolResultBlockParam => ({
        type: 'tool_result',
        tool_use_id: u.id,
        is_error: true,
        content,
      });
      if (toolCalls.length >= MAX_TOOL_CALLS) {
        results.push(err('Tool call limit reached.'));
        continue;
      }
      toolCalls.push({ name: u.name, input: u.input });
      if (!schemaFor(u.name)?.safeParse(u.input).success) {
        invalid++;
        results.push(err('Invalid tool input. Check the schema and retry once.'));
        continue;
      }
      // Reader failures become `unavailable` so the model says so instead of inventing data.
      const out = await run(u.name, u.input).catch(() => ({ unavailable: true }));
      const json = JSON.stringify(out, (_, v) => (typeof v === 'bigint' ? v.toString() : v));
      results.push({
        type: 'tool_result',
        tool_use_id: u.id,
        content: json.slice(0, TOOL_RESULT_CHARS),
      });
    }
    if (invalid > 1) {
      reply = 'I could not form a valid request. Please rephrase.';
      break;
    }
    history.push({ role: 'user', content: results });
  }

  const log = async (row: Record<string, unknown>) => {
    const { error } = await db.from('chat_log').insert({ session, ...row });
    if (error) throw new Error(`chat_log: ${error.message}`);
  };
  await log({ role: 'user', content: messages.at(-1)?.content ?? '' });
  await log({
    role: 'assistant',
    content: reply,
    tool_calls: toolCalls.length ? toolCalls : null,
    tokens_in: tokensIn,
    tokens_out: tokensOut,
    latency_ms: now() - started,
  });
  return { reply, proposals, tokens_in: tokensIn, tokens_out: tokensOut };
}

const fail = (error: string, status: number) => Response.json({ error }, { status });

/** A 401 response, or undefined for a valid operator session. */
export function unauthorized(req: Request) {
  try {
    requireOperator(req);
  } catch (e) {
    if (e instanceof Unauthorized) return fail('unauthorized', 401);
    throw e;
  }
}

const Body = z.object({
  messages: z
    .array(
      z.strictObject({ role: z.enum(['user', 'assistant']), content: z.string().min(1).max(2000) }),
    )
    .min(1)
    .max(40)
    .refine((m) => m.at(-1)?.role === 'user', 'last message must be from the user'),
});

export async function handleChat(
  req: Request,
  limiter: ReturnType<typeof createLimiter>,
  deps: Omit<RunDeps, 'session'>,
) {
  const denied = unauthorized(req);
  if (denied) return denied;
  if (!EnvSchema.shape.CHAT_ENABLED.parse(process.env.CHAT_ENABLED))
    return fail('Chat is off.', 503);
  const body = Body.safeParse(await req.json().catch(() => undefined));
  if (!body.success) return fail('invalid body', 400);

  // The parsed session cookie, so extra cookies in the header can't open a fresh rate window.
  const session = createHash('sha256').update(sessionToken(req)).digest('hex');
  const verdict = limiter.check(session);
  if (verdict === 'rate') return fail('Rate limit: 20 chat calls per hour.', 429);
  if (verdict === 'budget') return fail('Daily chat budget reached.', 429);

  // JSON, not streamed: replies are capped at 800 tokens and the tool loop runs server-side.
  const result = await runChat(body.data.messages, { ...deps, session });
  limiter.addTokens(result.tokens_in + result.tokens_out - TOKEN_RESERVE);
  return Response.json(result);
}

const Proposal = z.object({
  id: z.number(),
  ts: z.string(),
  param: z.enum(PROPOSAL_PARAMS),
  proposed: z.string(),
  kind: z.enum(['strategy', 'mandate']),
  status: z.string(),
});
type PropDeps = Pick<RunDeps, 'db' | 'readers' | 'now'>;

// Compare-and-set on status so a double click cannot apply twice.
async function claim(db: SupabaseClient, id: number, status: 'confirmed' | 'rejected' | 'expired') {
  const { data, error } = await db
    .from('proposals')
    .update({ status })
    .eq('id', id)
    .eq('status', 'pending')
    .select('id');
  if (error) throw new Error(`proposals: ${error.message}`);
  return (data?.length ?? 0) > 0;
}

async function loadPending(req: Request, rawId: string, { db, now }: PropDeps) {
  const denied = unauthorized(req);
  if (denied) return denied;
  const id = z.coerce.number().int().positive().safeParse(rawId);
  if (!id.success) return fail('invalid id', 400);
  const { data, error } = await db.from('proposals').select('*').eq('id', id.data).maybeSingle();
  if (error) throw new Error(`proposals: ${error.message}`);
  if (!data) return fail('Proposal not found', 404);
  const p = Proposal.parse(data);
  if (p.status !== 'pending') return fail(`Proposal is ${p.status}`, 409);
  if (now() - Date.parse(p.ts) > PROPOSAL_TTL_MS) {
    await claim(db, p.id, 'expired');
    return fail('Proposal expired', 410);
  }
  return p;
}

export async function handleConfirm(req: Request, rawId: string, deps: PropDeps) {
  const p = await loadPending(req, rawId, deps);
  if (p instanceof Response) return p;
  if (p.kind === 'mandate') return fail('Needs owner wallet signature', 409);
  const { db, readers } = deps;
  // Never trust the stored value: clamp again against the mandate as it is now.
  const [mandate, current] = await Promise.all([readers.mandate(), readers.strategy()]);
  const r = proposeChange(
    p.param === 'pool'
      ? { param: p.param, pool: p.proposed, rationale: 'confirm' }
      : { param: p.param, value: Number(p.proposed), rationale: 'confirm' },
    mandate,
    current,
  );
  if (r.kind === 'refused') return fail(r.reason, 409);
  if (r.kind === 'needs_owner_signature') return fail(r.diff, 409);
  if (!(await claim(db, p.id, 'confirmed'))) return fail('Proposal is no longer pending', 409);
  // A pool proposal is recorded as confirmed; switching pools needs a new vault, so nothing is written.
  if (r.kind === 'pool') return Response.json({ ok: true, param: r.param, proposed: r.proposed });
  const { error } = await db
    .from('strategy_params')
    .insert({ ...current, [r.param]: r.proposed, source_proposal: p.id });
  if (error) {
    await db.from('proposals').update({ status: 'pending' }).eq('id', p.id);
    throw new Error(`strategy_params: ${error.message}`);
  }
  return Response.json({ ok: true, param: r.param, proposed: r.proposed });
}

export async function handleReject(req: Request, rawId: string, deps: PropDeps) {
  const p = await loadPending(req, rawId, deps);
  if (p instanceof Response) return p;
  if (!(await claim(deps.db, p.id, 'rejected'))) return fail('Proposal is no longer pending', 409);
  return Response.json({ ok: true });
}

const mandateAbi = parseAbi([
  'function mandate() view returns (uint16 maxWidthTicks, uint16 maxCenterDevBps, uint32 twapWindow, uint256 maxNotionalUsd, uint256 maxSwapUsd, uint16 maxSwapDevBps, uint32 swapCooldownBlocks, uint16 stopLossBps)',
]);
const unavailable = { unavailable: true };

/** Service-role client and live readers. Server-only: never import from client code. */
export function liveDeps(): Omit<RunDeps, 'session' | 'anthropic'> {
  const env = EnvSchema.pick({ SUPABASE_URL: true, SUPABASE_SERVICE_ROLE_KEY: true }).parse(
    process.env,
  );
  const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
  const vault = (process.env.VAULT_ADDRESS || undefined) as Address | undefined;
  const readers: Readers = {
    position: async () => {
      const s = await readSnapshot({ vault });
      if (!s.position) return { band: null, paused: s.vault?.paused ?? null };
      const { tickLower, tickUpper, liquidity } = s.position;
      return {
        band: { tickLower, tickUpper, liquidity: liquidity.toString() },
        pool_tick: s.tick,
        in_range: s.tick >= tickLower && s.tick < tickUpper,
        paused: s.vault?.paused ?? null,
        usd_split_fees_il: unavailable,
      };
    },
    pnl: async () => unavailable, // no pnl reader exists yet
    mandate: async () => {
      if (!vault) throw new Error('VAULT_ADDRESS is not set');
      const m = await getClient().readContract({
        address: vault,
        abi: mandateAbi,
        functionName: 'mandate',
      });
      return MandateSchema.parse({
        maxWidthTicks: m[0],
        maxCenterDevBps: m[1],
        twapWindow: m[2],
        maxNotionalUsd: m[3],
        maxSwapUsd: m[4],
        maxSwapDevBps: m[5],
        swapCooldownBlocks: m[6],
        stopLossBps: m[7],
      });
    },
    strategy: async () => {
      const { data, error } = await db
        .from('strategy_params')
        .select(Object.keys(StrategyParamsSchema.shape).join(','))
        .order('id', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw new Error(`strategy_params: ${error.message}`);
      return data ? StrategyParamsSchema.parse(data) : DEFAULT_PARAMS;
    },
    actions: async (limit) =>
      must(
        await db
          .from('actions')
          .select('ts,kind,reason,status,tx_hash')
          .eq('source', 'live')
          .order('ts', { ascending: false })
          .limit(limit),
      ),
    hourReport: async (hourStart) => {
      const [report, payment] = await Promise.all([
        db.from('hour_reports').select('*').eq('hour_start', hourStart).maybeSingle(),
        db
          .from('payments')
          .select('status,status_reason')
          .eq('hour_start', hourStart)
          .maybeSingle(),
      ]);
      if (report.error || !report.data) return unavailable;
      return { report: report.data, payment: payment.data };
    },
    market: async () => {
      const s = await readSnapshot({ vault });
      return {
        pool_tick: s.tick,
        sqrt_price_x96: s.sqrtPriceX96.toString(),
        reference_tick: s.referenceTick,
        divergence_ticks: s.referenceTick === null ? null : s.tick - s.referenceTick,
        apro_btc_usd_8dp: s.apro?.answer.toString() ?? null,
        volatility: unavailable,
      };
    },
  };
  return { db, readers, now: Date.now };
}

// Built on first use, so an unauthenticated request never needs ANTHROPIC_API_KEY.
export function newAnthropic(): Llm {
  let client: Anthropic | undefined;
  return {
    messages: { create: (body, opts) => (client ??= new Anthropic()).messages.create(body, opts) },
  };
}

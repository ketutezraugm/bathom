import type { LocalAccount } from 'viem';
import type { z } from 'zod';
import { HspBlocked, HspToolError, connectHsp, type HspClient } from './client';
import {
  HSP_TOKEN,
  MERCHANT_NAME,
  chainConfigSchema,
  finalizeSchema,
  orderSchema,
  prepareSchema,
  queryPaymentSchema,
  submitSchema,
  type HspCtx,
  type HspOutcome,
  type HspStage,
  type Journal,
} from './types';

export interface HspDeps {
  client?: HspClient;
  /** Opens a session; the default is the live server. Unused when `client` is given. */
  connect?: () => Promise<HspClient>;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  /** Payer balance in raw token units; the flow aborts before signing when it is short. Skipped when absent. */
  balanceOf?: (token: string, payer: string) => Promise<bigint>;
}

type Ids = { flowId?: string; paymentRequestId?: string };

const QUOTE_EXPIRED = 30043;
const MAX_RE_PREPARES = 3;
const POLL_EVERY_MS = 15_000;
const POLL_FOR_MS = 10 * 60_000;
const PENDING = new Set([
  'payment-submitted',
  'payment-verified',
  'payment-processing',
  'payment-included',
]);
const SUCCESS = new Set(['payment-safe', 'payment-finalized']); // finalized is unverified

class TypedDataMismatch extends Error {
  constructor(readonly field: string) {
    super(`typed data mismatch: ${field}`);
  }
}

type Eip712 = z.infer<typeof prepareSchema>['eip712'];

const same = (a: unknown, b: string) =>
  typeof a === 'string' && a.toLowerCase() === b.toLowerCase();

// HSP quotes a small fee over the cart (live 12-02: 10,004 raw for 0.01 USD); allow 0.5%, at least 10 units.
function maxSigned(owed: bigint) {
  const fee = (owed * 50n) / 10_000n;
  return owed + (fee > 10n ? fee : 10n);
}

// pay_to is not part of the signed message, so the message itself must say: from us, to the payee,
// for no more than owed, on the chain and token the config named. Throws before anything is signed.
function checkTypedData(
  { domain, types, primaryType, message: m }: Eip712,
  ctx: HspCtx,
  tok: typeof HSP_TOKEN,
) {
  const bad = (field: string) => new TypedDataMismatch(field);
  if (primaryType !== 'TransferWithAuthorization') throw bad('primaryType');
  const declared = types[primaryType]?.map((f) => f.name) ?? [];
  if (!['from', 'to', 'value'].every((f) => declared.includes(f))) throw bad('types');
  if (!same(m.from, ctx.payer.address)) throw bad('from');
  if (!same(m.to, ctx.payTo)) throw bad('to');
  // chainToken only accepts a 6-decimal token, so owed USD micros are raw token units
  if (
    typeof m.value !== 'string' ||
    !/^\d+$/.test(m.value) ||
    BigInt(m.value) > maxSigned(ctx.amountMicros)
  )
    throw bad('value');
  if (Number(domain.chainId) !== tok.chainId) throw bad('chainId');
  if (!same(domain.verifyingContract, tok.address)) throw bad('verifyingContract');
}

const usd = (m: bigint) => `${m / 1_000_000n}.${(m % 1_000_000n).toString().padStart(6, '0')}`;

export async function runHspFlow(
  ctx: HspCtx,
  journal: Journal,
  deps: HspDeps = {},
): Promise<HspOutcome> {
  let client = deps.client;
  const connect = deps.connect ?? (() => connectHsp());
  try {
    client ??= await connect();
    return await run(client, ctx, journal, deps, deps.client ? undefined : connect);
  } catch (e) {
    if (e instanceof HspBlocked) return { outcome: 'blocked', statusReason: 'not allowlisted' };
    throw e;
  } finally {
    if (!deps.client) await client?.close();
  }
}

async function run(
  client: HspClient,
  ctx: HspCtx,
  journal: Journal,
  deps: HspDeps,
  fresh?: () => Promise<HspClient>,
): Promise<HspOutcome> {
  const now = deps.now ?? Date.now;
  const sleep = deps.sleep ?? ((ms) => new Promise<void>((r) => setTimeout(r, ms)));
  const save = (stage: HspStage, ids: Ids, lastStatus?: string) =>
    journal.write({
      hourStart: ctx.hourStart,
      stage,
      ...ids,
      lastStatus,
      updated: new Date(now()).toISOString(),
    });

  const rec = await journal.read(ctx.hourStart);
  let ids: Ids = { flowId: rec?.flowId, paymentRequestId: rec?.paymentRequestId };
  const stage = rec?.stage;

  // A journaled "submitted" means submit_payment may already have gone out: never repeat it, only poll.
  if (stage !== 'submitted') {
    const { net, tok } = await chainToken(client);
    if (!ids.flowId) {
      const order = await createOrder(client, ctx, now(), net, tok);
      ids = { flowId: order.flow_id, paymentRequestId: order.payment_request_id };
      await save('ordered', ids);
    }
    for (let attempt = 0; ; attempt++) {
      try {
        const prep = await client.callTool(
          'prepare_payment',
          { flow_id: ids.flowId, payer: ctx.payer.address, protocol: 'eip3009' },
          prepareSchema,
        );
        if (prep.pay_to.toLowerCase() !== ctx.payTo.toLowerCase())
          throw new Error(`prepare_payment pay_to ${prep.pay_to} is not ${ctx.payTo}`);
        checkTypedData(prep.eip712, ctx, HSP_TOKEN);
        await save('prepared', ids);
        if (deps.balanceOf) {
          const bal = await deps.balanceOf(
            String(prep.eip712.domain.verifyingContract ?? ''),
            ctx.payer.address,
          );
          if (bal < BigInt(prep.token_total_raw))
            throw new Error(`insufficient balance ${bal} < ${prep.token_total_raw}`);
        }
        const signature = await ctx.payer.signTypedData(
          prep.eip712 as Parameters<LocalAccount['signTypedData']>[0],
        );
        const fin = await client.callTool(
          'finalize_payment',
          {
            signature,
            payment_payload: prep.payment_payload,
            payment_mandate_contents: prep.payment_mandate_contents,
            cart_hash: prep.cart_hash,
          },
          finalizeSchema,
        );
        await save('finalized', ids);
        await save('submitted', ids); // write-ahead: a crash inside submit_payment resumes by polling
        await client.callTool(
          'submit_payment',
          { payment_mandate_json: fin.payment_mandate_json ?? fin },
          submitSchema,
        );
        break;
      } catch (e) {
        if (e instanceof TypedDataMismatch)
          return { ...ids, outcome: 'payment-failed', statusReason: e.message };
        if (!(e instanceof HspToolError && e.code === QUOTE_EXPIRED)) throw e;
        if (attempt >= MAX_RE_PREPARES)
          return { ...ids, outcome: 'payment-failed', statusReason: 'quote kept expiring' };
      }
    }
  }
  return poll(fresh ? (q) => once(fresh, q) : (q) => q(client), ids, now, sleep, save);
}

type ChainConfig = z.infer<typeof chainConfigSchema>;
type Net = ChainConfig['networks'][number];
type Tok = ChainConfig['tokens'][number];

// Pay only in the pinned token: owed USD micros are raw units only at 6 decimals.
async function chainToken(client: HspClient) {
  const cfg = await client.callTool('get_chain_config', {}, chainConfigSchema);
  const net = cfg.networks.find((n) => n.chain_id === HSP_TOKEN.chainId);
  const tok = cfg.tokens.find(
    (t) =>
      t.chain_id === HSP_TOKEN.chainId &&
      same(t.address, HSP_TOKEN.address) &&
      t.payment_protocol === 'eip3009' &&
      t.decimals === 6,
  );
  if (!net || !tok)
    throw new Error(`pinned HSP token ${HSP_TOKEN.address} is not in the chain config`);
  return { net, tok };
}

function createOrder(client: HspClient, ctx: HspCtx, nowMs: number, net: Net, tok: Tok) {
  const id = `bathom-${ctx.hourStart}-${ctx.termsHash.slice(2, 10)}`;
  // Every argument shape here is unverified: the spike never reached the server.
  return client.callTool(
    'create_order',
    {
      merchant_name: MERCHANT_NAME,
      pay_to: ctx.payTo,
      cart_mandate: {
        contents: {
          id,
          cart_expiry: new Date(nowMs + 30 * 60_000).toISOString(),
          payment_request: {
            method_data: [
              {
                supported_methods: 'https://www.x402.org/',
                data: {
                  x402Version: 2,
                  network: net.network ?? net.name,
                  chain_id: net.chain_id,
                  contract_address: tok.address,
                  coin: tok.symbol,
                },
              },
            ],
            details: {
              id,
              total: {
                label: 'Total',
                amount: { currency: 'USD', value: usd(ctx.amountMicros) },
              },
            },
          },
        },
      },
    },
    orderSchema,
  );
}

type QueryReply = z.infer<typeof queryPaymentSchema>;
type Query = (q: (c: HspClient) => Promise<QueryReply>) => Promise<QueryReply>;

async function once<T>(connect: () => Promise<HspClient>, f: (c: HspClient) => Promise<T>) {
  const c = await connect();
  try {
    return await f(c);
  } finally {
    // The reply is already in hand; a failed close must not throw away a payment-safe status.
    await c.close().catch((e: unknown) => console.error('hsp close', e));
  }
}

// The live server kept answering payment-included on one session after the payment was safe (12-02),
// so each poll gets its own session when the flow owns the connection.
async function poll(
  query: Query,
  ids: Ids,
  now: () => number,
  sleep: (ms: number) => Promise<void>,
  save: (s: HspStage, i: Ids, status?: string) => Promise<void>,
): Promise<HspOutcome> {
  const start = now();
  for (;;) {
    const q = await query((c) =>
      c.callTool(
        'query_payment',
        {
          flow_id: ids.flowId,
          payment_request_id: ids.paymentRequestId,
          expected_merchant_name: MERCHANT_NAME,
        },
        queryPaymentSchema,
      ),
    );
    await save('submitted', ids, q.status);
    if (SUCCESS.has(q.status))
      return { ...ids, outcome: 'payment-safe', txHash: q.payment?.tx_signature };
    if (q.status === 'payment-failed')
      return { ...ids, outcome: 'payment-failed', statusReason: q.status_reason ?? 'unknown' };
    if (q.status === 'payment-timeout') return { ...ids, outcome: 'payment-timeout' };
    if (!PENDING.has(q.status)) throw new Error(`unknown HSP status ${q.status}`);
    if (now() - start >= POLL_FOR_MS) return { ...ids, outcome: 'payment-timeout' };
    await sleep(POLL_EVERY_MS);
  }
}

import { privateKeyToAccount } from 'viem/accounts';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  approvalMessage,
  handleApprove,
  type ApproveDeps,
} from '../app/api/client/approve/handler';
import type { HourCtx } from '../../pay-agent/src/hourly';
import { ClientMandateSchema, signMandate } from '../../pay-agent/src/mandate';
import { run as mandateStage } from '../../pay-agent/src/stages/mandate';

const owner = privateKeyToAccount(`0x${'11'.repeat(32)}`);
const stranger = privateKeyToAccount(`0x${'44'.repeat(32)}`);
const payTo = '0x00000000000000000000000000000000000000aa';
const termsHash = `0x${'cd'.repeat(32)}` as const;
const HOUR = '2026-11-29T10:00:00.000Z';
const NOW = new Date('2026-11-29T11:05:00Z');
const OWED = 3_200_000n;

type Row = { stage: string; status: string; flow_id?: string };

// One in-memory stand-in for the tables both the route and the pay-agent stage touch.
function world() {
  const payments = new Map<string, Row>([[HOUR, { stage: 'done', status: 'paused_for_owner' }]]);
  const approvals = new Map<string, bigint>();
  let mandate: unknown;
  const deps: ApproveDeps = {
    now: () => NOW,
    owner: async () => owner.address,
    held: async (hour, terms) =>
      payments.get(hour)?.status === 'paused_for_owner' && terms === termsHash ? OWED : null,
    approved: async (hour) => approvals.has(hour),
    grant: async (a) => {
      if (approvals.has(a.hour_start)) return false;
      approvals.set(a.hour_start, BigInt(a.owed_micros));
      payments.set(a.hour_start, { stage: 'ordered', status: 'approved_by_owner' });
      return true;
    },
  };
  const db = {
    readPayment: async (_t: string, h: string) => payments.get(h),
    clientMandate: async () => mandate,
    paidToday: async () => 0n,
    approvedMicros: async (_t: string, h: string) => approvals.get(h) ?? 0n,
    pending: () =>
      [...payments].filter(([, r]) => r.status === 'approved_by_owner').map(([h]) => h),
  };
  const setMandate = async () => {
    const raw = {
      id: '1',
      owner: owner.address,
      max_usd_per_hour: '2.00',
      max_usd_per_day: '10.00',
      payee_allowlist: [payTo],
      pinned_terms_hash: termsHash,
      owner_sig: `0x${'00'.repeat(65)}`,
      valid_until: '2026-12-31T00:00:00.000Z',
    };
    mandate = { ...raw, owner_sig: await signMandate(ClientMandateSchema.parse(raw), owner) };
  };
  return { deps, db, payments, setMandate };
}

const expires = new Date(NOW.getTime() + 5 * 60_000).toISOString();
async function post(deps: ApproveDeps, over: { signer?: typeof owner; expires_at?: string } = {}) {
  const body = {
    hour_start: HOUR,
    terms_hash: termsHash,
    owed_micros: OWED.toString(),
    expires_at: over.expires_at ?? expires,
  };
  const signature = await (over.signer ?? owner).signMessage({ message: approvalMessage(body) });
  return handleApprove(JSON.stringify({ ...body, signature }), deps);
}

let w: ReturnType<typeof world>;
beforeEach(async () => {
  w = world();
  await w.setMandate();
});

describe('POST /api/client/approve', () => {
  it('rejects a signature from anyone but the mandate owner (401)', async () => {
    expect((await post(w.deps, { signer: stranger })).status).toBe(401);
    expect(w.payments.get(HOUR)?.status).toBe('paused_for_owner');
  });

  it('rejects an expired approval and one that expires too far out (401)', async () => {
    const past = new Date(NOW.getTime() - 1000).toISOString();
    const far = new Date(NOW.getTime() + 3600_000).toISOString();
    expect((await post(w.deps, { expires_at: past })).status).toBe(401);
    expect((await post(w.deps, { expires_at: far })).status).toBe(401);
  });

  it('rejects malformed bodies (400)', async () => {
    expect((await handleApprove('not json', w.deps)).status).toBe(400);
    expect((await handleApprove(JSON.stringify({ hour_start: 'x' }), w.deps)).status).toBe(400);
  });

  it('refuses an hour that is not held, or whose owed amount changed (409)', async () => {
    expect((await post({ ...w.deps, held: async () => null })).status).toBe(409);
    expect((await post({ ...w.deps, held: async () => OWED + 1n })).status).toBe(409);
  });

  it('a good approval raises the cap once; the held hour pays once; a replay is 401', async () => {
    const paid: string[] = [];
    const ctx = (hour: string) =>
      ({
        hourStart: new Date(hour),
        termsHash,
        terms: { pay_to: payTo },
        result: { owedUsdMicros: OWED },
        deps: { db: w.db, now: () => NOW, config: { CLIENT_OWNER_ADDRESS: owner.address } },
      }) as unknown as HourCtx;
    // The runner re-runs open rows each hour; reaching the hsp stage is one payment.
    const resume = async () => {
      for (const h of w.db.pending()) {
        if ((await mandateStage(ctx(h))).next !== 'hsp') continue;
        paid.push(h);
        w.payments.set(h, { stage: 'submitted', status: 'payment-safe', flow_id: 'f' });
      }
    };

    expect((await mandateStage(ctx(HOUR))).next).toBe('done'); // held
    await resume();
    expect(paid).toEqual([]);

    expect((await post(w.deps)).status).toBe(200);
    expect((await post(w.deps)).status).toBe(401); // second approval of the same hour
    await resume();
    await resume();
    expect(paid).toEqual([HOUR]);
  });
});

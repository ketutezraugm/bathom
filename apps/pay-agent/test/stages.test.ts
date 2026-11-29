import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Terms } from '@bathom/shared';
import { zeroHash, type Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  attestPaymentLink: vi.fn(),
  client: undefined as import('../src/hsp/client').HspClient | undefined,
}));
vi.mock('@bathom/shared', async (orig) => ({
  ...(await orig<typeof import('@bathom/shared')>()),
  attestPaymentLink: mocks.attestPaymentLink,
}));
// The stage connects to the real HSP URL; the test hands it the mock server's client instead.
vi.mock('../src/hsp/flow', async (orig) => {
  const flow = await orig<typeof import('../src/hsp/flow')>();
  return {
    ...flow,
    runHspFlow: (c: never, j: never) => flow.runHspFlow(c, j, { client: mocks.client }),
  };
});

import { parseConfig } from '../src/config';
import type { Db, PaymentStatusRow } from '../src/db';
import { runHour, STAGES, type HourCtx } from '../src/hourly';
import { HspBlocked, connectHsp, type HspClient } from '../src/hsp/client';
import type { JournalRec } from '../src/hsp/types';
import type { PaymentRow } from '../src/journal';
import { ClientMandateSchema, signMandate } from '../src/mandate';
import { startMockHsp, type MockHsp } from './hsp-mock/server';

const HOUR = new Date('2026-11-29T10:00:00Z');
const HOUR_ISO = HOUR.toISOString();
const owner = privateKeyToAccount(`0x${'33'.repeat(32)}`);
const stranger = privateKeyToAccount(`0x${'44'.repeat(32)}`);
const payTo = '0x00000000000000000000000000000000000000aa';
const termsHash: Hex = `0x${'cd'.repeat(32)}`;
const METER_UID: Hex = `0x${'ab'.repeat(32)}`;
const LINK_UID: Hex = `0x${'ef'.repeat(32)}`;

type Row = PaymentRow & Partial<PaymentStatusRow> & { hsp_tx_hash?: string; link_uid?: string };

async function mandateRow(signer = owner) {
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
  return { ...raw, owner_sig: await signMandate(ClientMandateSchema.parse(raw), signer) };
}

function memoryDb(mandate: unknown, paidToday = 0n) {
  const rows = new Map<string, Row>();
  const get = (t: string, h: string) => rows.get(`${t}|${h}`);
  const merge = (r: Row) =>
    void rows.set(`${r.terms_hash}|${r.hour_start}`, { ...get(r.terms_hash, r.hour_start), ...r });
  return {
    rows,
    meterUid: async () => null,
    upsertHourReport: async () => undefined,
    writeHeartbeat: async () => undefined,
    upsertPayment: async (r: PaymentRow) => merge(r),
    recordPayment: async (r: PaymentStatusRow) => merge(r as Row),
    readPayment: async (t: string, h: string) => get(t, h),
    readLink: async (t: string, h: string) => get(t, h) ?? null,
    pendingPayments: async () => [],
    clientMandate: async () => mandate,
    paidToday: async () => paidToday,
    approvedMicros: async () => 0n,
  };
}

let dir: string;
let mock: MockHsp;
beforeEach(async () => {
  vi.clearAllMocks();
  dir = await mkdtemp(join(tmpdir(), 'stages-'));
  mock = await startMockHsp(payTo);
  mocks.client = await connectHsp(mock.url);
  mocks.attestPaymentLink.mockResolvedValue(LINK_UID);
});
afterEach(async () => {
  await mocks.client?.close();
  await mock.close();
  await rm(dir, { recursive: true, force: true });
});

const terms = { pay_to: payTo } as unknown as Terms;
const result = (owed: bigint) =>
  ({ owedUsdMicros: owed, blocksInBand: 1, blocksTotal: 1800, meterVersion: '1.0.0' }) as never;

async function drive(owed: bigint, given?: ReturnType<typeof memoryDb>, live = true) {
  const db = given ?? memoryDb(await mandateRow());
  const config = parseConfig({
    PAYER_PRIVATE_KEY: `0x${'22'.repeat(32)}`,
    OPERATOR_ADDRESS: owner.address,
    VAULT_ADDRESS: owner.address,
    TERMS_URL: 'https://example.test/terms.json',
    PINNED_TERMS_HASH: termsHash,
    SUPABASE_URL: 'https://example.test',
    SUPABASE_SERVICE_ROLE_KEY: 'k',
    HSP_LIVE: String(live),
  });
  const ctx: HourCtx = {
    hourStart: HOUR,
    terms,
    termsHash,
    result: result(owed),
    meterUid: METER_UID,
    deps: {
      db: db as unknown as Db,
      config,
      wallet: {} as never,
      journalFile: join(dir, 'journal.json'),
      now: () => new Date('2026-11-29T11:05:00Z'),
    },
  };
  // terms, meter and attest are covered by hourly.test.ts; start at zero.
  const skip = { run: async () => ({ next: 'zero' as const }) };
  const r = await runHour(ctx, { ...STAGES, terms: skip, meter: skip, attest: skip });
  expect(r.error).toBeUndefined();
  return { ...r, db };
}
const names = () => mock.calls.map((c) => c.name);

describe('zero, mandate, hsp and paylink stages', () => {
  it('owed 0 skips HSP and attests the PaymentLink as skipped_zero', async () => {
    const { ctx, db } = await drive(0n);
    expect(ctx.status).toBe('skipped_zero');
    expect(mock.calls).toHaveLength(0);
    expect(mocks.attestPaymentLink).toHaveBeenCalledWith(
      expect.objectContaining({ meterUID: METER_UID, status: 'skipped_zero', hspTxHash: zeroHash }),
      expect.anything(),
    );
    expect(db.rows.get(`${termsHash}|${HOUR_ISO}`)).toMatchObject({
      status: 'skipped_zero',
      link_uid: LINK_UID,
    });
  });

  it('over the hourly cap pauses for the owner without an order', async () => {
    const { ctx } = await drive(3_200_000n);
    expect(ctx.status).toBe('paused_for_owner');
    expect(ctx.statusReason).toBe('hour_cap');
    expect(names()).not.toContain('create_order');
    expect(mocks.attestPaymentLink).not.toHaveBeenCalled();
  });

  it('a mandate signed by someone else pauses for the owner', async () => {
    const { ctx } = await drive(1_000_000n, memoryDb(await mandateRow(stranger)));
    expect(ctx).toMatchObject({ status: 'paused_for_owner', statusReason: 'mandate_sig' });
    expect(mock.calls).toHaveLength(0);
  });

  it('day cap counts what was already paid today', async () => {
    const { ctx } = await drive(1_000_000n, memoryDb(await mandateRow(), 9_500_000n));
    expect(ctx).toMatchObject({ status: 'paused_for_owner', statusReason: 'day_cap' });
  });

  it('HSP_LIVE=false is blocked: HSP off, no calls and no PaymentLink', async () => {
    const { ctx } = await drive(1_000_000n, undefined, false);
    expect(ctx.status).toBe('blocked: HSP off');
    expect(mock.calls).toHaveLength(0);
    expect(mocks.attestPaymentLink).not.toHaveBeenCalled();
  });

  it('a 403 from HSP is blocked: not allowlisted and writes no PaymentLink', async () => {
    await mocks.client?.close();
    mocks.client = {
      callTool: async () => {
        throw new HspBlocked('403');
      },
      close: async () => undefined,
    } as unknown as HspClient;
    const { ctx } = await drive(1_000_000n);
    expect(ctx.status).toBe('blocked: not allowlisted');
    expect(mocks.attestPaymentLink).not.toHaveBeenCalled();
  });

  it('the full path pays and links the PaymentLink to the MeterHour UID', async () => {
    const { ctx, db } = await drive(1_000_000n);
    expect(ctx.status).toBe('payment-safe');
    expect(mocks.attestPaymentLink).toHaveBeenCalledWith(
      expect.objectContaining({
        meterUID: METER_UID,
        hspPaymentRequestId: 'pr-1',
        hspTxHash: '0xabc',
        status: 'payment-safe',
      }),
      expect.anything(),
    );
    expect(db.rows.get(`${termsHash}|${HOUR_ISO}`)).toMatchObject({
      status: 'payment-safe',
      hsp_tx_hash: '0xabc',
      link_uid: LINK_UID,
    });
  });

  it('payment-failed keeps the reason and attests it', async () => {
    mock.handlers.query_payment = () => ({ status: 'payment-failed', status_reason: 'no funds' });
    const { ctx, db } = await drive(1_000_000n);
    expect(ctx).toMatchObject({ status: 'payment-failed', statusReason: 'no funds' });
    expect(mocks.attestPaymentLink).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'payment-failed' }),
      expect.anything(),
    );
    expect(db.rows.get(`${termsHash}|${HOUR_ISO}`)).toMatchObject({ status_reason: 'no funds' });
  });

  it('a journaled submitted row resumes by polling and never orders again', async () => {
    const rec: JournalRec = {
      hourStart: HOUR_ISO,
      stage: 'submitted',
      flowId: 'flow-1',
      paymentRequestId: 'pr-1',
      updated: '2026-11-29T11:01:00.000Z',
    };
    await writeFile(join(dir, 'journal.json'), JSON.stringify({ [HOUR_ISO]: rec }));
    const { ctx } = await drive(1_000_000n);
    expect(ctx.status).toBe('payment-safe');
    expect(names()).toEqual(['query_payment']);
  });

  it('an hour that is already paid is not paid again', async () => {
    const db = memoryDb(await mandateRow());
    await drive(1_000_000n, db);
    const calls = mock.calls.length;
    const again = await drive(1_000_000n, db);
    expect(again.ctx.status).toBe('payment-safe');
    expect(mock.calls).toHaveLength(calls);
  });
});

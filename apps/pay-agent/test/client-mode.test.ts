import { describe, expect, it } from 'vitest';
import { parseConfig } from '../src/config';
import { createMemoryDb } from '../src/db';

const env = {
  PAYER_PRIVATE_KEY: `0x${'22'.repeat(32)}`,
  OPERATOR_ADDRESS: `0x${'11'.repeat(20)}`,
  VAULT_ADDRESS: `0x${'33'.repeat(20)}`,
  TERMS_URL: 'https://example.test/terms.json',
  PINNED_TERMS_HASH: `0x${'00'.repeat(32)}`,
};

describe('client mode (no Supabase)', () => {
  it('parses without Supabase env', () => {
    const c = parseConfig(env);
    expect(c.SUPABASE_URL).toBeUndefined();
    expect(c.HSP_LIVE).toBe(false);
  });

  it('memory db keeps reports and payments, and has no mandate', async () => {
    const db = createMemoryDb();
    const uid = `0x${'ab'.repeat(32)}` as const;
    expect(await db.meterUid('h')).toBeNull();
    await db.upsertHourReport({ hour_start: 'h', meter_uid: uid } as never);
    expect(await db.meterUid('h')).toBe(uid);
    await db.recordPayment({
      hour_start: 'h',
      terms_hash: 't',
      status: 'x',
      stage: 'done',
      updated: 'u',
    });
    expect(await db.readPayment('t', 'h')).toMatchObject({ status: 'x' });
    expect(await db.clientMandate()).toBeNull();
    expect(await db.paidToday('h')).toBe(0n);
  });
});

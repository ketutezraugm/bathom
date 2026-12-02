import { TermsSchema, signTerms, termsHash } from '@bathom/shared';
import { privateKeyToAccount } from 'viem/accounts';
import { describe, expect, it } from 'vitest';
import { aggregate, verifiedMakers } from '../lib/market';

const H1 = `0x${'a1'.repeat(32)}` as const;
const H2 = `0x${'b2'.repeat(32)}` as const;
const att = (termsHash: string, attester: string, inBand: number, total: number, owed: string) => ({
  termsHash,
  attester,
  blocksInBand: inBand,
  blocksTotal: total,
  owedUsdMicros: owed,
});

describe('aggregate', () => {
  it('sums per terms hash, counts distinct attesters, shares blocks in band', () => {
    const r = aggregate([
      att(H1, '0x01', 900, 1800, '500000'),
      att(H1, '0x01', 1800, 1800, '1000000'),
      att(H1, '0x02', 0, 1800, '0'),
      att(H2, '0x03', 10, 20, '7'),
    ]);
    expect(r.get(H1)).toEqual({
      hours: 3,
      inBand: 2700,
      total: 5400,
      owedMicros: '1500000',
      clients: 2,
    });
    expect(r.get(H2)?.clients).toBe(1);
  });

  it('keys hashes case-insensitively and ignores nothing else', () => {
    const r = aggregate([
      att(H1.toUpperCase().replace('0X', '0x'), '0xAA', 1, 2, '3'),
      att(H1, '0xaa', 1, 2, '3'),
    ]);
    expect(r.get(H1)).toMatchObject({ hours: 2, clients: 1 });
  });
});

describe('verifiedMakers', () => {
  const account = privateKeyToAccount(`0x${'11'.repeat(32)}`);
  const base = {
    version: 1,
    merchant_name: 'Bathom',
    pool: '0xd9EA2cE468957Ba49cCC38C4758Ed6ecD561449A',
    chain_id: 177,
    band_bps: 200,
    l_min_usd_micros: 1,
    price_usd_micros_per_hour: 2,
    reference: 'pool-twap-1800s',
    pay_to: account.address,
    valid_from: '2026-12-01T00:00:00.000Z',
    valid_until: '2026-12-31T00:00:00.000Z',
    meter_version: '1.0.0',
    signer: account.address,
  } as const;

  it('keeps a signed document and drops a forged or malformed one', async () => {
    const signature = await signTerms(base as never, account);
    const good = { ...base, signature };
    const forged = { ...good, band_bps: 300 };
    const rows = [
      { terms_hash: termsHash(good), json: good },
      { terms_hash: 'x', json: forged },
      { terms_hash: 'y', json: { nope: true } },
    ];
    const out = await verifiedMakers(rows);
    expect(out).toHaveLength(1);
    expect(out[0]?.termsHash).toBe(termsHash(good));
    expect(TermsSchema.safeParse(out[0]?.terms).success).toBe(true);
  });
});

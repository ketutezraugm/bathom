import { describe, expect, it } from 'vitest';
import { POOL, TermsSchema } from '../src';

const terms = {
  version: 1,
  merchant_name: 'Bathom',
  pool: POOL,
  chain_id: 177,
  band_bps: 200,
  l_min_usd_micros: 100_000000,
  price_usd_micros_per_hour: 1_000000,
  reference: 'pool-twap-1800s',
  pay_to: '0x000000000000000000000000000000000000dEaD',
  valid_from: '2026-11-30T00:00:00Z',
  valid_until: '2026-12-07T00:00:00Z',
  meter_version: '1.0.0',
  signer: '0x000000000000000000000000000000000000beef',
  signature: '0x1234',
};

describe('TermsSchema', () => {
  it('parses the example terms', () => {
    expect(TermsSchema.parse(terms)).toEqual(terms);
  });

  it('rejects an extra field', () => {
    expect(TermsSchema.safeParse({ ...terms, apy: 12 }).success).toBe(false);
  });
});

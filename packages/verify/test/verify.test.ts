import { METER_HOUR_UID, termsHash, type AttestationView, type Terms } from '@bathom/shared';
import { METER_VERSION, type HourResult } from '@bathom/meter';
import { zeroHash, type Hex } from 'viem';
import { describe, expect, it, vi } from 'vitest';
import { verifyAttestation, type VerifyDeps } from '../src/verify';

const addr = '0x1111111111111111111111111111111111111111';
const terms: Terms = {
  version: 1,
  merchant_name: 'Bathom',
  pool: addr,
  chain_id: 177,
  band_bps: 100,
  l_min_usd_micros: 1_000_000,
  price_usd_micros_per_hour: 1_000_000,
  reference: 'pool-twap-1800s',
  pay_to: addr,
  valid_from: '2026-11-01T00:00:00.000Z',
  valid_until: '2026-12-31T00:00:00.000Z',
  meter_version: METER_VERSION,
  signer: addr,
  signature: '0x00',
} as Terms;
const hash = termsHash(terms);
const samplesHash: Hex = `0x${'ab'.repeat(32)}`;
const derived: HourResult = {
  blocksInBand: 1692,
  blocksTotal: 1800,
  owedUsdMicros: 940000n,
  samplesHash,
  meterVersion: METER_VERSION,
};
const view = (
  fields: Record<string, unknown> = {},
  schema: Hex = METER_HOUR_UID,
): AttestationView => ({
  uid: zeroHash,
  schema,
  attester: addr,
  recipient: addr,
  refUID: zeroHash,
  time: 1,
  fields: {
    termsHash: hash,
    fromBlock: 100n,
    toBlock: 1899n,
    blocksInBand: 1692,
    blocksTotal: 1800,
    owedUsdMicros: 940000n,
    meterVersion: METER_VERSION,
    samplesHash,
    ...fields,
  },
});
const deps = (o: Partial<VerifyDeps> & { att?: AttestationView } = {}): VerifyDeps => ({
  readAttestation: async () => o.att ?? view(),
  fetchTerms: async () => [terms],
  replay: async () => [],
  aggregate: () => derived,
  ...o,
});
const run = (d: VerifyDeps, rpcs = ['a']) => verifyAttestation(zeroHash, { rpcs, deps: d });

describe('verifyAttestation', () => {
  it('prints the match line and passes', async () => {
    const r = await run(deps());
    expect(r.ok).toBe(true);
    expect(r.lines).toContain(
      'blocksInBand 1692 (attested 1692)  owed 940000 micros (attested 940000)  samplesHash match',
    );
  });

  it('fails with a field diff on one mismatch', async () => {
    const r = await run(deps({ att: view({ blocksInBand: 1690 }) }));
    expect(r.ok).toBe(false);
    expect(r.lines.join('\n')).toMatch(/blocksInBand.*1692.*1690|blocksInBand.*1690.*1692/);
  });

  it('names an unknown meterVersion', async () => {
    const r = await run(deps({ att: view({ meterVersion: '9.9.9' }) }));
    expect(r.ok).toBe(false);
    expect(r.lines.join('\n')).toContain('9.9.9');
  });

  it('falls back to the second rpc', async () => {
    const replay = vi.fn(async (_f: bigint, _t: bigint, _v: Hex, rpc: string) => {
      if (rpc === 'bad') throw new Error('rate limited');
      return [];
    });
    const r = await run(deps({ replay }), ['bad', 'good']);
    expect(r.ok).toBe(true);
    expect(replay.mock.calls.map((c) => c[3])).toEqual(['bad', 'good']);
  });

  it('fails when every rpc fails', async () => {
    const replay = async () => {
      throw new Error('down');
    };
    await expect(run(deps({ replay }), ['a', 'b'])).rejects.toThrow('down');
  });

  it('fails on a terms hash mismatch', async () => {
    const other = { ...terms, band_bps: 200 };
    const r = await run(deps({ fetchTerms: async () => [other] }));
    expect(r.ok).toBe(false);
    expect(r.lines.join('\n')).toMatch(/terms/i);
  });

  it('fails on a wrong schema', async () => {
    const r = await run(deps({ att: view({}, `0x${'cd'.repeat(32)}`) }));
    expect(r.ok).toBe(false);
    expect(r.lines.join('\n')).toMatch(/schema/i);
  });
});

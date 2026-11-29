import { concatHex, keccak256, toHex, type Hex } from 'viem';
import { inBand } from './inband';
import type { BlockSample, HourResult, MeterTerms } from './types';

// Keep equal to package.json version; bathom-verify checks it.
export const METER_VERSION = '1.0.0';

export function hourAggregate(samples: BlockSample[], t: MeterTerms): HourResult {
  if (samples.length === 0) throw new Error('hourAggregate: no samples');
  let next = samples[0]?.blockNumber;
  for (const s of samples) {
    if (s.blockNumber !== next)
      throw new Error(`hourAggregate: samples not consecutive at block ${s.blockNumber}`);
    next = s.blockNumber + 1n;
  }
  const bits = samples.map((s) => inBand(s, t).inBand);
  const blocksInBand = bits.filter(Boolean).length;
  // samplesHash = keccak256(one byte per block (0x01 in band, 0x00 not), then 32-byte block hashes, all in block order)
  const bytes: Hex[] = [
    toHex(Uint8Array.from(bits, (b) => (b ? 1 : 0))),
    ...samples.map((s) => s.blockHash),
  ];
  return {
    blocksInBand,
    blocksTotal: samples.length,
    owedUsdMicros: (t.price_usd_micros_per_hour * BigInt(blocksInBand)) / BigInt(samples.length),
    samplesHash: keccak256(concatHex(bytes)),
    meterVersion: METER_VERSION,
  };
}

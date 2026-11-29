import type { Address } from 'viem';
import { poolAbi } from '../abi/pool';
import { getClient } from './client';

// Same field names as the meter's v3math TickInfo.
export type TickInfo = { tick: number; liquidityNet: bigint };

const MAX_TICK = 887272;
const CHUNK = 500;

/** Every initialised tick of the pool, ascending: full tickBitmap scan, then one `ticks` multicall. */
export async function readTickMap(pool: Address, block?: bigint): Promise<TickInfo[]> {
  const client = getClient();
  const read = <const C extends readonly unknown[]>(contracts: C) =>
    client.multicall({
      contracts: contracts as never,
      blockNumber: block,
      allowFailure: false,
      batchSize: 100_000,
    });
  const spacing = await client.readContract({
    address: pool,
    abi: poolAbi,
    functionName: 'tickSpacing',
    blockNumber: block,
  });

  const minWord = Math.floor(Math.floor(-MAX_TICK / spacing) / 256);
  const maxWord = Math.floor(Math.floor(MAX_TICK / spacing) / 256);
  const words: number[] = [];
  for (let w = minWord; w <= maxWord; w++) words.push(w);

  const bitmaps: bigint[] = [];
  for (let i = 0; i < words.length; i += CHUNK) {
    const part = words
      .slice(i, i + CHUNK)
      .map(
        (w) => ({ address: pool, abi: poolAbi, functionName: 'tickBitmap', args: [w] }) as const,
      );
    bitmaps.push(...((await read(part)) as bigint[]));
  }

  const ticks: number[] = [];
  words.forEach((w, i) => {
    for (let b = 0; b < 256; b++)
      if (((bitmaps[i] ?? 0n) >> BigInt(b)) & 1n) ticks.push((w * 256 + b) * spacing);
  });
  if (!ticks.length) return [];

  const info = (await read(
    ticks.map((t) => ({ address: pool, abi: poolAbi, functionName: 'ticks', args: [t] }) as const),
  )) as readonly (readonly [bigint, bigint, ...unknown[]])[];
  return ticks
    .map((tick, i) => ({ tick, liquidityNet: info[i]?.[1] ?? 0n }))
    .sort((a, b) => a.tick - b.tick);
}

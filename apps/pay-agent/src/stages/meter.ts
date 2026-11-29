import { hourAggregate } from '@bathom/meter';
import { BLOCK_TIME_S, getClient, replayHour } from '@bathom/shared';
import type { Address } from 'viem';
import type { HourCtx } from '../hourly';

/** First block with timestamp >= ts, by bisection over [1, head]. */
async function firstAtOrAfter(ts: bigint, head: bigint): Promise<bigint> {
  const client = getClient();
  let lo = 1n;
  let hi = head;
  while (lo < hi) {
    const mid = (lo + hi) / 2n;
    const { timestamp } = await client.getBlock({ blockNumber: mid });
    if (timestamp >= ts) hi = mid;
    else lo = mid + 1n;
  }
  return lo;
}

export async function run(ctx: HourCtx) {
  const { terms } = ctx;
  if (!terms) throw new Error('meter: no verified terms in ctx');
  const start = BigInt(Math.floor(ctx.hourStart.getTime() / 1000));
  const end = start + 3600n;

  // The range defines what is paid: first block >= hourStart through the last block < hourStart + 1 h.
  const head = await getClient().getBlock();
  if (head.timestamp < end + BigInt(BLOCK_TIME_S)) throw new Error('meter: hour not final yet');
  const fromBlock = await firstAtOrAfter(start, head.number);
  const toBlock = (await firstAtOrAfter(end, head.number)) - 1n;

  const samples = await replayHour(fromBlock, toBlock, {
    vault: ctx.deps.config.VAULT_ADDRESS as Address,
  });
  const result = hourAggregate(samples, {
    band_bps: terms.band_bps,
    l_min_usd_micros: BigInt(terms.l_min_usd_micros),
    price_usd_micros_per_hour: BigInt(terms.price_usd_micros_per_hour),
  });
  return { next: 'attest' as const, patch: { fromBlock, toBlock, result } };
}

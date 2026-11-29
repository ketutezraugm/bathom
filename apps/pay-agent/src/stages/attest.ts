import { attestMeterHour } from '@bathom/shared';
import type { Address } from 'viem';
import type { HourCtx } from '../hourly';

export async function run(ctx: HourCtx) {
  const { fromBlock, toBlock, result, termsHash } = ctx;
  if (fromBlock === undefined || toBlock === undefined || !result || !termsHash)
    throw new Error('attest: ctx is missing the meter result');
  const { db, wallet, config } = ctx.deps;
  const hour = ctx.hourStart.toISOString();

  const meterUid = await attestMeterHour(
    { vault: config.VAULT_ADDRESS as Address, termsHash, fromBlock, toBlock, ...result },
    { wallet, findExisting: () => db.meterUid(hour) },
  );
  // Straight after the UID returns: a crash before this write is only covered by the 2,000-block log scan.
  await db.upsertHourReport({
    hour_start: hour,
    terms_hash: termsHash,
    from_block: Number(fromBlock),
    to_block: Number(toBlock),
    blocks_in_band: result.blocksInBand,
    blocks_total: result.blocksTotal,
    owed_usd_micros: result.owedUsdMicros.toString(),
    meter_uid: meterUid,
    meter_version: result.meterVersion,
  });
  return { next: 'zero' as const, patch: { meterUid } };
}

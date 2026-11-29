import type { HourCtx } from '../hourly';

// Nothing owed means no order at all; the PaymentLink still records that the hour was skipped.
export async function run(ctx: HourCtx) {
  if (!ctx.result) throw new Error('zero: ctx is missing the meter result');
  if (ctx.result.owedUsdMicros > 0n) return { next: 'mandate' as const };
  return { next: 'paylink' as const, patch: { status: 'skipped_zero' } };
}

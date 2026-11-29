import { attestPaymentLink } from '@bathom/shared';
import { zeroHash, type Address, type Hex } from 'viem';
import type { HourCtx } from '../hourly';

const LINKED = ['payment-safe', 'payment-failed', 'skipped_zero'];

export async function run(ctx: HourCtx) {
  const { status, meterUid, termsHash } = ctx;
  if (!status || !LINKED.includes(status)) return { next: 'done' as const };
  if (!meterUid || !termsHash) throw new Error('paylink: ctx is missing the MeterHour UID');
  const { db, wallet, config, now } = ctx.deps;
  const hour = ctx.hourStart.toISOString();

  const row = await db.readLink(termsHash, hour);
  const linkUid = await attestPaymentLink(
    {
      vault: config.VAULT_ADDRESS as Address,
      meterUID: meterUid,
      hspPaymentRequestId: row?.payment_request_id ?? '',
      hspTxHash: (row?.hsp_tx_hash as Hex | undefined) ?? zeroHash,
      status,
    },
    { wallet, findExisting: async () => (row?.link_uid as Hex | null | undefined) ?? null },
  );
  await db.recordPayment({
    hour_start: hour,
    terms_hash: termsHash,
    status,
    stage: 'paylink',
    link_uid: linkUid,
    updated: now().toISOString(),
  });
  return { next: 'done' as const };
}

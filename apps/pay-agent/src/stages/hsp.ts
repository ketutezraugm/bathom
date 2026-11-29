import type { Address, Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import type { HourCtx } from '../hourly';
import { runHspFlow } from '../hsp/flow';
import { createJournal } from '../journal';

export async function run(ctx: HourCtx) {
  const { terms, termsHash, result } = ctx;
  if (!terms || !termsHash || !result) throw new Error('hsp: ctx is missing terms or result');
  const { db, config, journalFile, now } = ctx.deps;
  const hour = ctx.hourStart.toISOString();
  const end = (status: string, statusReason?: string) => ({
    next: 'done' as const,
    patch: { status, statusReason },
  });

  if (!config.HSP_LIVE) return end('blocked: HSP off');
  // Paid already (a retry after a failed PaymentLink): go straight to the link.
  if ((await db.readPayment(termsHash, hour))?.status === 'payment-safe')
    return { next: 'paylink' as const, patch: { status: 'payment-safe' } };

  const out = await runHspFlow(
    {
      amountMicros: result.owedUsdMicros,
      payTo: terms.pay_to as Address,
      termsHash,
      hourStart: hour,
      payer: privateKeyToAccount(config.PAYER_PRIVATE_KEY as Hex),
    },
    createJournal(db, termsHash, journalFile),
  );

  switch (out.outcome) {
    case 'blocked':
      return end(`blocked: ${out.statusReason}`);
    case 'payment-timeout':
      // No status on purpose: the runner would stamp stage 'done' and hide the open row from a resume.
      return { next: 'done' as const };
    case 'payment-failed':
      return {
        next: 'paylink' as const,
        patch: { status: out.outcome, statusReason: out.statusReason },
      };
    case 'payment-safe':
      await db.recordPayment({
        hour_start: hour,
        terms_hash: termsHash,
        status: out.outcome,
        stage: 'submitted',
        hsp_tx_hash: out.txHash,
        updated: now().toISOString(),
      });
      return { next: 'paylink' as const, patch: { status: out.outcome } };
  }
}

import { isAddressEqual, type Address } from 'viem';
import type { HourCtx } from '../hourly';
import { ClientMandateSchema, checkMandate, verifyMandateSig } from '../mandate';

const IN_FLIGHT = ['ordered', 'prepared', 'finalized', 'submitted'];

export async function run(ctx: HourCtx) {
  const { terms, termsHash, result } = ctx;
  if (!terms || !termsHash || !result) throw new Error('mandate: ctx is missing terms or result');
  const { db, now } = ctx.deps;
  const hour = ctx.hourStart.toISOString();
  const pause = (reason: string) => ({
    next: 'done' as const,
    patch: { status: 'paused_for_owner', statusReason: reason },
  });

  // An order already placed (or paid) was approved when it was placed; a lapsed mandate must not strand it.
  // An owner-approved reset row has stage 'ordered' but no order yet, so it still faces the check.
  const prior = await db.readPayment(termsHash, hour);
  if (
    prior &&
    ((IN_FLIGHT.includes(prior.stage) && prior.flow_id) || prior.status === 'payment-safe')
  )
    return { next: 'hsp' as const };

  const raw = await db.clientMandate();
  if (!raw) return pause('no_mandate');
  const mandate = ClientMandateSchema.parse(raw);
  // The row is writable by the payee side, so its own `owner` proves nothing: pin the client's address.
  const pinned = ctx.deps.config.CLIENT_OWNER_ADDRESS;
  if (!pinned || !isAddressEqual(mandate.owner, pinned as Address)) return pause('mandate_owner');
  if (!(await verifyMandateSig(mandate))) return pause('mandate_sig');
  const check = checkMandate(mandate, {
    owedMicros: result.owedUsdMicros,
    payTo: terms.pay_to as Address,
    termsHash,
    dayTotalMicros: await db.paidToday(hour),
    approvedMicros: await db.approvedMicros(termsHash, hour),
    now: now(),
  });
  return check.ok ? { next: 'hsp' as const } : pause(check.rule);
}

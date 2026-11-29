import { verifyTerms } from '@bathom/shared';
import type { Address } from 'viem';
import type { HourCtx } from '../hourly';

export async function run(ctx: HourCtx) {
  const { config, now } = ctx.deps;
  const res = await fetch(config.TERMS_URL, { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`terms fetch ${config.TERMS_URL}: HTTP ${res.status}`);
  const v = await verifyTerms(await res.json(), {
    allowSigner: config.OPERATOR_ADDRESS as Address,
    pinnedHash: config.PINNED_TERMS_HASH,
    now: now(),
  });
  if (!v.ok) {
    const patch = { status: 'paused_for_owner', statusReason: `terms: ${v.reason}` };
    return { next: 'done' as const, patch };
  }
  return { next: 'meter' as const, patch: { terms: v.terms, termsHash: v.termsHash } };
}

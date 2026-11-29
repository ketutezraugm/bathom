import {
  isAddress,
  isAddressEqual,
  keccak256,
  recoverMessageAddress,
  toBytes,
  type Address,
  type Hex,
  type LocalAccount,
} from 'viem';
import { z } from 'zod';

// Same shapes as packages/shared schemas/common.ts, which the shared index does not export.
const address = z.string().refine((s): s is Address => isAddress(s), 'invalid address');
const hex = z.string().regex(/^0x[0-9a-fA-F]*$/, 'invalid hex') as z.ZodType<Hex>;

// DB numeric strings ("2.00") become USD micros; more than 6 decimals would lose money silently.
const usdMicros = z
  .union([z.string(), z.number()])
  .transform((v) => String(v))
  .pipe(z.string().regex(/^\d+(\.\d{1,6})?$/, 'usd amount needs at most 6 decimals'))
  .transform((s) => {
    const [whole, frac = ''] = s.split('.');
    return BigInt(whole + frac.padEnd(6, '0'));
  });

// ARCHITECTURE 8.3 / 10. `owner` is not a column yet; the signature check needs it.
export const ClientMandateSchema = z.strictObject({
  id: z.string(),
  owner: address,
  max_usd_per_hour: usdMicros,
  max_usd_per_day: usdMicros,
  payee_allowlist: z.array(address),
  pinned_terms_hash: hex,
  owner_sig: hex,
  valid_until: z.iso.datetime(),
});
export type ClientMandate = z.output<typeof ClientMandateSchema>;

export type MandateCheck = { ok: true } | { ok: false; rule: string };

// Cheapest-to-explain failures first: a stale or foreign mandate is never judged on amounts.
export function checkMandate(
  m: ClientMandate,
  i: { owedMicros: bigint; payTo: Address; termsHash: Hex; dayTotalMicros: bigint; now: Date },
): MandateCheck {
  if (i.now > new Date(m.valid_until)) return { ok: false, rule: 'expired' };
  if (i.termsHash.toLowerCase() !== m.pinned_terms_hash.toLowerCase())
    return { ok: false, rule: 'terms_hash' };
  if (!m.payee_allowlist.some((a) => isAddressEqual(a, i.payTo)))
    return { ok: false, rule: 'payee' };
  if (i.owedMicros > m.max_usd_per_hour) return { ok: false, rule: 'hour_cap' };
  if (i.dayTotalMicros + i.owedMicros > m.max_usd_per_day) return { ok: false, rule: 'day_cap' };
  return { ok: true };
}

// Flat fields with sorted keys, like terms; bigints print as decimal strings.
export function mandateHash(m: Omit<ClientMandate, 'owner_sig'> & { owner_sig?: Hex }): Hex {
  const entries = Object.entries(m).filter(([k]) => k !== 'owner_sig');
  const sorted = Object.fromEntries(entries.sort(([a], [b]) => (a < b ? -1 : 1)));
  const json = JSON.stringify(sorted, (_, v) => (typeof v === 'bigint' ? v.toString() : v));
  return keccak256(toBytes(json));
}

export const signMandate = (
  m: Omit<ClientMandate, 'owner_sig'>,
  account: LocalAccount,
): Promise<Hex> => account.signMessage({ message: { raw: mandateHash(m) } });

export async function verifyMandateSig(m: ClientMandate): Promise<boolean> {
  const recovered = await recoverMessageAddress({
    message: { raw: mandateHash(m) },
    signature: m.owner_sig,
  }).catch(() => null);
  return recovered !== null && isAddressEqual(recovered, m.owner);
}

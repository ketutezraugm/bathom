import {
  isAddressEqual,
  keccak256,
  recoverMessageAddress,
  toBytes,
  type LocalAccount,
  type Address,
  type Hex,
} from 'viem';
import { TermsSchema, type Terms } from './schemas/terms';

type Unsigned = Omit<Terms, 'signature'>;

export type VerifyResult =
  { ok: true; termsHash: Hex; terms: Terms } | { ok: false; reason: string };

// Terms are flat, so JSON.stringify over sorted keys is a canonical form.
export function canonicalize(t: Unsigned): string {
  const entries = Object.entries(t).filter(([k]) => k !== 'signature');
  return JSON.stringify(Object.fromEntries(entries.sort(([a], [b]) => (a < b ? -1 : 1))));
}

export const termsHash = (t: Unsigned): Hex => keccak256(toBytes(canonicalize(t)));

export function signTerms(t: Unsigned, account: LocalAccount): Promise<Hex> {
  return account.signMessage({ message: { raw: termsHash(t) } });
}

export async function verifyTerms(
  input: unknown,
  o: { allowSigner: Address; pinnedHash?: Hex; now: Date },
): Promise<VerifyResult> {
  const parsed = TermsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, reason: 'schema' };
  const terms = parsed.data;
  if (!isAddressEqual(terms.signer, o.allowSigner))
    return { ok: false, reason: 'signer_not_allowed' };

  const hash = termsHash(terms);
  const recovered = await recoverMessageAddress({
    message: { raw: hash },
    signature: terms.signature,
  }).catch(() => null);
  if (!recovered || !isAddressEqual(recovered, o.allowSigner)) {
    return { ok: false, reason: 'bad_signature' };
  }

  if (o.now < new Date(terms.valid_from)) return { ok: false, reason: 'not_yet_valid' };
  if (o.now > new Date(terms.valid_until)) return { ok: false, reason: 'expired' };
  if (o.pinnedHash && o.pinnedHash.toLowerCase() !== hash)
    return { ok: false, reason: 'hash_mismatch' };
  return { ok: true, termsHash: hash, terms };
}

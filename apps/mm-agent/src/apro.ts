import { APRO_DECIMALS, type Snapshot } from '@bathom/shared';

/** USD per BTC from the snapshot's APRO read (already an EOA call); null when missing or not a positive number. */
export function readApro(snap: Snapshot): { price: number; updatedAt: number } | null {
  if (!snap.apro) return null;
  const price = Number(snap.apro.answer) / 10 ** APRO_DECIMALS;
  return price > 0 && Number.isFinite(price)
    ? { price, updatedAt: Number(snap.apro.updatedAt) }
    : null;
}

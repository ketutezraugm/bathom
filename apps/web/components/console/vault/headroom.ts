import type { Mandate } from '@bathom/shared';

const pct = (n: number) => Math.min(100, Math.max(0, n));

// USDT amounts are 6-decimal bigints; stopLossPct is how far value can fall before trip() works, null with no value.
export function headroom(m: Mandate, v: { width: number; value: bigint; hwm: bigint }) {
  const threshold = (v.hwm * BigInt(m.stopLossBps)) / 10_000n;
  return {
    widthPct: pct((v.width / m.maxWidthTicks) * 100),
    notionalPct: m.maxNotionalUsd ? pct((Number(v.value) / Number(m.maxNotionalUsd)) * 100) : 0,
    stopLossPct: v.value > 0n ? pct((Number(v.value - threshold) / Number(v.value)) * 100) : null,
  };
}

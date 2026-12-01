import type { Mandate } from '@bathom/shared';

const pct = (n: number) => Math.min(100, Math.max(0, n));

// USDT amounts are 6-decimal bigints. Every bar fills toward its limit; full means the limit is reached.
// stopLossPct is how far value can fall before trip() works (null with no value); stopBarPct is the drawdown
// from the high as a share of the allowed drawdown (null with no high).
export function headroom(m: Mandate, v: { width: number; value: bigint; hwm: bigint }) {
  const threshold = (v.hwm * BigInt(m.stopLossBps)) / 10_000n;
  const allowed = v.hwm - threshold;
  const drawn = v.value < v.hwm ? v.hwm - v.value : 0n;
  return {
    widthPct: pct((v.width / m.maxWidthTicks) * 100),
    notionalPct: m.maxNotionalUsd ? pct((Number(v.value) / Number(m.maxNotionalUsd)) * 100) : 0,
    stopLossPct: v.value > 0n ? pct((Number(v.value - threshold) / Number(v.value)) * 100) : null,
    drawdownPct: v.hwm > 0n ? pct((Number(drawn) / Number(v.hwm)) * 100) : null,
    stopBarPct: allowed > 0n ? pct((Number(drawn) / Number(allowed)) * 100) : null,
    threshold,
  };
}

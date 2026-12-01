import type { Mandate } from '@bathom/shared';

// 1 tick is about 0.01%, so a band of W ticks spans ±W/2 bps, which is ±W/200 percent.
const halfWidthPct = (ticks: number) => ticks / 200;

export function widthDiffCopy(currentTicks: number, proposedTicks: number, maxTicks: number) {
  const verb = proposedTicks >= currentTicks ? 'Widening' : 'Narrowing';
  return `${verb} to ±${halfWidthPct(proposedTicks)}% would use ${Math.round((proposedTicks / maxTicks) * 100)}% of your width limit`;
}

// Only the fields the propose tool can raise need a unit conversion: USD caps are stored in micros.
export function mandateWith(base: Mandate, p: { mandateField: keyof Mandate; proposed: number }) {
  const usd = p.mandateField === 'maxNotionalUsd' || p.mandateField === 'maxSwapUsd';
  return { ...base, [p.mandateField]: usd ? BigInt(Math.round(p.proposed * 1e6)) : p.proposed };
}

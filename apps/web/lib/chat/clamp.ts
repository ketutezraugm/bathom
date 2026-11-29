export const TICK_SPACING = 60;

/** Floor to the pool's tick spacing, then cap. */
export const clampWidth = (ticks: number, cap: number) =>
  Math.min(Math.floor(ticks / TICK_SPACING) * TICK_SPACING, cap);

export const clampMax = (value: number, cap: number) => Math.min(value, cap);

/** Mandate USD is a 6-decimal bigint; strategy params are plain USD numbers. */
export const usdFromMicros = (micros: bigint) => Number(micros) / 1e6;

import {
  CEILINGS,
  POOL_NAMES,
  ProposalInput,
  type Mandate,
  type PoolName,
  type StrategyParams,
} from '@bathom/shared';
import { clampMax, clampWidth, TICK_SPACING, usdFromMicros } from './clamp';

type Change = { param: keyof StrategyParams; current: number; proposed: number; diff: string };
export type ProposeResult =
  | ({ kind: 'strategy'; clamped: boolean } & Change)
  | ({ kind: 'needs_owner_signature'; mandateField: keyof Mandate } & Change)
  | { kind: 'pool'; param: 'pool'; current: PoolName; proposed: PoolName; diff: string }
  | { kind: 'refused'; reason: string };

// The pool this deployment's vault runs on; a pool proposal is only ever recorded, never applied.
const RUNNING_POOL: PoolName = 'WBTC/USDT';

const refuse = (reason: string): ProposeResult => ({ kind: 'refused', reason });
const pct = (v: number, cap: number) => Math.round((v / cap) * 100);

// Per param: mandate cap, hard ceiling, label and formatter. The mandate alone decides.
function limits(param: Exclude<keyof StrategyParams, 'band_width_ticks'>, m: Mandate) {
  const usd = (n: number) => `$${n}`;
  const bps = (n: number) => `${n} bps`;
  const notionalCeiling = usdFromMicros(CEILINGS.maxNotionalUsd);
  return {
    max_notional_usd: {
      cap: usdFromMicros(m.maxNotionalUsd),
      ceiling: notionalCeiling,
      label: 'notional',
      fmt: usd,
    },
    swap_cap_usd: {
      cap: usdFromMicros(m.maxSwapUsd),
      ceiling: notionalCeiling,
      label: 'swap',
      fmt: usd,
    },
    recentre_threshold_bps: {
      cap: m.maxCenterDevBps,
      ceiling: 10_000,
      label: 'recentre threshold',
      fmt: bps,
    },
    arb_threshold_bps: { cap: m.maxSwapDevBps, ceiling: 10_000, label: 'arb threshold', fmt: bps },
  }[param];
}

export function proposeChange(
  input: unknown,
  mandate: Mandate,
  current: StrategyParams,
): ProposeResult {
  const parsed = ProposalInput.safeParse(input);
  if (!parsed.success) return refuse(`Invalid proposal: ${parsed.error.issues[0]?.message}`);
  const { param, value } = parsed.data;
  if (param === 'pool') {
    if (!POOL_NAMES.some((n) => n === value))
      return refuse(`Pool must be one of ${POOL_NAMES.join(', ')}.`);
    const proposed = value as PoolName;
    if (proposed === RUNNING_POOL) return refuse(`${RUNNING_POOL} is already the running pool.`);
    return {
      kind: 'pool',
      param,
      current: RUNNING_POOL,
      proposed,
      diff: `Moving to ${proposed} needs a second vault deployed by the owner; confirming only records the proposal`,
    };
  }
  if (typeof value !== 'number') return refuse('Value must be a number.');
  if (value <= 0) return refuse('Value must be above zero.');
  const now = current[param];

  if (param === 'band_width_ticks') {
    if (value > CEILINGS.maxWidthTicks)
      return refuse(
        `Width ${value} ticks is above the hard ceiling of ${CEILINGS.maxWidthTicks} ticks.`,
      );
    if (value < TICK_SPACING) return refuse(`Width must be at least ${TICK_SPACING} ticks.`);
    const cap = mandate.maxWidthTicks;
    const snapped = Math.floor(value / TICK_SPACING) * TICK_SPACING;
    const verb = snapped >= now ? 'Widening' : 'Narrowing';
    if (snapped > cap)
      return {
        kind: 'needs_owner_signature',
        param,
        current: now,
        proposed: snapped,
        mandateField: 'maxWidthTicks',
        diff: `${verb} to ${snapped} ticks is above your ${cap}-tick width limit; raising the limit needs the owner wallet signature`,
      };
    return {
      kind: 'strategy',
      param,
      current: now,
      proposed: clampWidth(value, cap),
      clamped: snapped !== value,
      diff: `${verb} to ${snapped} ticks would use ${pct(snapped, cap)}% of your ${cap}-tick width limit`,
    };
  }

  const { cap, ceiling, label, fmt } = limits(param, mandate);
  if (value > ceiling)
    return refuse(`The ${label} limit cannot exceed the hard ceiling of ${fmt(ceiling)}.`);
  const proposed = clampMax(value, cap);
  const clamped = proposed !== value;
  return {
    kind: 'strategy',
    param,
    current: now,
    proposed,
    clamped,
    diff: clamped
      ? `${fmt(value)} is above your ${fmt(cap)} ${label} limit, so it is clamped to ${fmt(proposed)}; raising the limit needs the owner wallet signature`
      : `Setting ${label} to ${fmt(proposed)} would use ${pct(proposed, cap)}% of your ${fmt(cap)} ${label} limit`,
  };
}

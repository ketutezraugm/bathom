import { z } from 'zod';
import { POOL_NAMES } from '../chains';

export const PROPOSAL_PARAMS = [
  'band_width_ticks',
  'max_notional_usd',
  'recentre_threshold_bps',
  'swap_cap_usd',
  'arb_threshold_bps',
  'pool',
] as const;

// Input of the chat `propose_change` tool; parsed server-side, never trusted from the model.
export const ProposalInput = z.strictObject({
  param: z.enum(PROPOSAL_PARAMS),
  // Numbers stay plain numbers (a number-or-name union made the model send "250" as a string, 12-02).
  value: z.number().finite().optional(),
  pool: z.enum(POOL_NAMES).optional(),
  rationale: z.string().min(1).max(500),
});
export type ProposalInput = z.infer<typeof ProposalInput>;

// Row of `strategy_params`: what mm-agent applies inside the mandate.
export const StrategyParamsSchema = z.strictObject({
  band_width_ticks: z.number().int().positive(),
  max_notional_usd: z.number().positive(),
  recentre_threshold_bps: z.number().int().nonnegative(),
  swap_cap_usd: z.number().nonnegative(),
  arb_threshold_bps: z.number().int().nonnegative(),
});
export type StrategyParams = z.infer<typeof StrategyParamsSchema>;

// Used until an operator confirms a strategy_params row. D4: about ±1% band.
export const DEFAULT_PARAMS: StrategyParams = {
  band_width_ticks: 180,
  recentre_threshold_bps: 50,
  swap_cap_usd: 50,
  arb_threshold_bps: 80,
  max_notional_usd: 250,
};

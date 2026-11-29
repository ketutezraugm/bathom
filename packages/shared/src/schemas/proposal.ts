import { z } from 'zod';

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
  value: z.number().finite(),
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

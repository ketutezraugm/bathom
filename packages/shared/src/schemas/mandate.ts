import { z } from 'zod';
import { CEILINGS } from '../chains';

// On-chain Mandate struct (ARCHITECTURE 4.2): uint16/uint32 as number, uint256 as bigint, like viem.
export const MandateSchema = z.strictObject({
  maxWidthTicks: z.number().int().min(1).max(CEILINGS.maxWidthTicks),
  maxCenterDevBps: z.number().int().min(0).max(10_000),
  twapWindow: z.number().int().min(1),
  maxNotionalUsd: z.bigint().min(0n).max(CEILINGS.maxNotionalUsd),
  maxSwapUsd: z.bigint().min(0n),
  maxSwapDevBps: z.number().int().min(0).max(10_000),
  swapCooldownBlocks: z.number().int().min(0),
  stopLossBps: z.number().int().min(0).max(10_000),
});
export type Mandate = z.infer<typeof MandateSchema>;

export const DEFAULT_MANDATE: Mandate = {
  maxWidthTicks: 400,
  maxCenterDevBps: 50,
  twapWindow: 1800,
  maxNotionalUsd: 250_000000n,
  maxSwapUsd: 50_000000n,
  maxSwapDevBps: 150,
  swapCooldownBlocks: 30,
  stopLossBps: 9000,
};

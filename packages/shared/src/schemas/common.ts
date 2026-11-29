import { isAddress, type Address, type Hex } from 'viem';
import { z } from 'zod';

export const address = z.string().refine((s): s is Address => isAddress(s), 'invalid address');
export const hex = z.string().regex(/^0x[0-9a-fA-F]*$/, 'invalid hex') as z.ZodType<Hex>;
export const uint = z.number().int().nonnegative();

import { z } from 'zod';
import { MERCHANT_NAME } from '../chains';
import { address, hex, uint } from './common';

// ARCHITECTURE 6.1. Strict: an unknown field would change nothing the signer saw, so reject it.
export const TermsSchema = z.strictObject({
  version: z.literal(1),
  merchant_name: z.literal(MERCHANT_NAME),
  pool: address,
  chain_id: z.literal(177),
  band_bps: uint.min(1).max(10_000),
  l_min_usd_micros: uint,
  price_usd_micros_per_hour: uint,
  reference: z.literal('pool-twap-1800s'),
  pay_to: address,
  valid_from: z.iso.datetime(),
  valid_until: z.iso.datetime(),
  meter_version: z.string().regex(/^\d+\.\d+\.\d+$/),
  signer: address,
  signature: hex,
});
export type Terms = z.infer<typeof TermsSchema>;

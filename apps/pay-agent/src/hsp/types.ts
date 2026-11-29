import type { Address, Hex, LocalAccount } from 'viem';
import { z } from 'zod';

export const MERCHANT_NAME = 'Bathom';

// Shapes come from spikes/hsp-mcp; none has been confirmed by a live reply (403 IP block), so all are unverified.
const token = z.looseObject({
  address: z.string(),
  symbol: z.string().optional(),
  coin: z.string().optional(),
  payment_protocol: z.string().optional(),
});
export const chainConfigSchema = z.looseObject({
  networks: z.array(
    z.looseObject({
      chain_id: z.union([z.number(), z.string()]),
      network: z.string().optional(),
      name: z.string().optional(),
      tokens: z.array(token).default([]),
    }),
  ),
}); // unverified
export const orderSchema = z.looseObject({ flow_id: z.string(), payment_request_id: z.string() }); // unverified
export const prepareSchema = z.looseObject({
  payment_request_id: z.string().optional(),
  pay_to: z.string(),
  cart_hash: z.string(),
  token_total_raw: z.union([z.string(), z.number()]),
  eip712: z.object({
    domain: z.record(z.string(), z.unknown()),
    types: z.record(z.string(), z.array(z.object({ name: z.string(), type: z.string() }))),
    primaryType: z.string(),
    message: z.record(z.string(), z.unknown()),
  }),
  payment_payload: z.unknown(),
  payment_mandate_contents: z.unknown(),
}); // unverified
export const finalizeSchema = z.looseObject({ payment_mandate_json: z.unknown().optional() }); // unverified; spike falls back to the whole reply
export const submitSchema = z.unknown(); // unverified: reply fields never seen
export const queryPaymentSchema = z.looseObject({
  status: z.string(),
  status_reason: z.string().optional(),
  attribution_verified: z.boolean().optional(),
  payment: z.looseObject({ tx_signature: z.string().optional() }).optional(),
}); // unverified

export type HspStage = 'ordered' | 'prepared' | 'finalized' | 'submitted';

export interface HspCtx {
  amountMicros: bigint; // USD micros, 1_000_000 = 1 USD
  payTo: Address;
  termsHash: Hex;
  hourStart: string;
  payer: LocalAccount;
  chainId?: number; // picks the network in get_chain_config; first one otherwise
}

export type HspOutcome = { flowId?: string; paymentRequestId?: string } & (
  | { outcome: 'payment-safe'; txHash?: string }
  | { outcome: 'payment-failed'; statusReason: string }
  | { outcome: 'payment-timeout' }
  | { outcome: 'blocked'; statusReason: string }
);

export interface JournalRec {
  hourStart: string;
  stage: HspStage;
  flowId?: string;
  paymentRequestId?: string;
  lastStatus?: string;
  updated: string;
}

export interface Journal {
  write(rec: JournalRec): Promise<void>;
  read(hourStart: string): Promise<JournalRec | null>;
}

export function memoryJournal(): Journal {
  const rows = new Map<string, JournalRec>();
  return {
    write: async (rec) => void rows.set(rec.hourStart, { ...rec }),
    read: async (hourStart) => rows.get(hourStart) ?? null,
  };
}

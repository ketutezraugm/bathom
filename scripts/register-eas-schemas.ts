// Usage: npx tsx --env-file=.env scripts/register-eas-schemas.ts
// Sends mainnet txs (gas only) from the payer key; run only after the owner's yes (T18).
import { createWalletClient, http } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { EnvSchema, hashkey, registerSchemas } from '@bathom/shared';

const env = EnvSchema.pick({ PAYER_PRIVATE_KEY: true, RPC_URL: true }).parse(process.env);
const wallet = createWalletClient({
  account: privateKeyToAccount(env.PAYER_PRIVATE_KEY),
  chain: hashkey,
  transport: http(env.RPC_URL),
});

const uids = await registerSchemas(wallet);
console.log(`MeterHour   ${uids.meterHour}`);
console.log(`PaymentLink ${uids.paymentLink}`);

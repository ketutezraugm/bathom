// Usage: npx tsx --env-file=.env scripts/record-action.ts <kind> <tx> <reason>
// Inserts one `actions` row for a tx already on chain; the block and status come from its receipt.
import { createClient } from '@supabase/supabase-js';
import { keccak256, stringToHex } from 'viem';
import { z } from 'zod';
import { EnvSchema, getClient } from '@bathom/shared';

const [kind, tx, reason] = z
  .tuple([
    z.enum(['recentre', 'swap', 'trip', 'pause', 'revert']),
    z.string().regex(/^0x[0-9a-fA-F]{64}$/, 'tx must be a 32-byte hash'),
    z.string().min(1),
  ])
  .parse(process.argv.slice(2));
const env = EnvSchema.pick({ SUPABASE_URL: true, SUPABASE_SERVICE_ROLE_KEY: true }).parse(
  process.env,
);

const client = getClient();
const receipt = await client.getTransactionReceipt({ hash: tx as `0x${string}` });
const { timestamp } = await client.getBlock({ blockNumber: receipt.blockNumber });

const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
const { error } = await db.from('actions').insert({
  ts: new Date(Number(timestamp) * 1000).toISOString(),
  block: Number(receipt.blockNumber),
  kind,
  reason,
  reason_hash: keccak256(stringToHex(reason)),
  tx_hash: tx,
  status: receipt.status === 'success' ? 'ok' : 'reverted',
  source: 'live',
});
if (error) throw new Error(`insert actions: ${error.message}`);
console.log(`recorded ${kind} ${tx} at block ${receipt.blockNumber}`);

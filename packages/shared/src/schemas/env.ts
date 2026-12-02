import { z } from 'zod';
import { POOL_NAMES } from '../chains';
import { address, hex } from './common';

const flag = z.stringbool().default(false);

// Every env var in .env.example. Each app parses only what it needs:
// EnvSchema.pick({ RPC_URL: true, OPERATOR_PRIVATE_KEY: true }).parse(process.env)
export const EnvSchema = z.object({
  RPC_URL: z.url(),
  RPC_URL_FALLBACK: z.url(),
  FORK_BLOCK: z.coerce.number().int().positive().optional(),
  BLOCKSCOUT_API_URL: z.url(),
  OWNER_ADDRESS: address,
  OPERATOR_ADDRESS: address,
  CLIENT_OWNER_ADDRESS: address,
  OPERATOR_PRIVATE_KEY: hex,
  PAYER_PRIVATE_KEY: hex,
  OPERATOR_CONSOLE_ADDRESS: address,
  VAULT_ADDRESS: address,
  SUPABASE_URL: z.url(),
  SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  LOCAL_DB_URL: z.string().optional(),
  JOURNAL_FILE: z.string().min(1),
  HSP_MCP_URL: z.url(),
  TERMS_URL: z.url(),
  PINNED_TERMS_HASH: hex,
  ANTHROPIC_API_KEY: z.string().min(1),
  SESSION_SECRET: z.string().min(32),
  SENTRY_DSN: z.url().optional(),
  DEMO_MODE_DEFAULT: flag,
  CHAT_ENABLED: flag,
  HSP_LIVE: flag,
  ARB_ENABLED: flag,
  MM_ENABLED: flag,
  POOL_NAME: z.enum(POOL_NAMES).default('WBTC/USDT'),
});
export type Env = z.infer<typeof EnvSchema>;

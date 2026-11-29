import { EnvSchema } from '@bathom/shared';

const ConfigSchema = EnvSchema.pick({
  PAYER_PRIVATE_KEY: true,
  OPERATOR_ADDRESS: true,
  VAULT_ADDRESS: true,
  TERMS_URL: true,
  PINNED_TERMS_HASH: true,
  SUPABASE_URL: true,
  SUPABASE_SERVICE_ROLE_KEY: true,
  HSP_LIVE: true,
}).extend({
  RPC_URL: EnvSchema.shape.RPC_URL.optional(), // the shared client defaults it
  // The Docker volume of apps/pay-agent/Dockerfile; a relative default would be lost on restart.
  JOURNAL_FILE: EnvSchema.shape.JOURNAL_FILE.default('/var/lib/bathom/journal.json'),
});

export type Config = ReturnType<typeof parseConfig>;
export const parseConfig = (env: Record<string, string | undefined>) => ConfigSchema.parse(env);

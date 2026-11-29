import { EnvSchema } from '@bathom/shared';

const ConfigSchema = EnvSchema.pick({
  PAYER_PRIVATE_KEY: true,
  OPERATOR_ADDRESS: true,
  VAULT_ADDRESS: true,
  TERMS_URL: true,
  PINNED_TERMS_HASH: true,
  HSP_LIVE: true,
}).extend({
  // Absent in client mode; the mandate stage refuses every mandate without it.
  CLIENT_OWNER_ADDRESS: EnvSchema.shape.CLIENT_OWNER_ADDRESS.optional(),
  // Both absent means client mode: an outside client's run writes nothing to our database.
  SUPABASE_URL: EnvSchema.shape.SUPABASE_URL.optional(),
  SUPABASE_SERVICE_ROLE_KEY: EnvSchema.shape.SUPABASE_SERVICE_ROLE_KEY.optional(),
  RPC_URL: EnvSchema.shape.RPC_URL.optional(), // the shared client defaults it
  // The Docker volume of apps/pay-agent/Dockerfile; a relative default would be lost on restart.
  JOURNAL_FILE: EnvSchema.shape.JOURNAL_FILE.default('/var/lib/bathom/journal.json'),
});

export type Config = ReturnType<typeof parseConfig>;
export const parseConfig = (env: Record<string, string | undefined>) => ConfigSchema.parse(env);

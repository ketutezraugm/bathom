import { EnvSchema } from '@bathom/shared';

// One process runs one pool and one vault; VAULT_ADDRESS must be the vault deployed on POOL_NAME.
export const config = EnvSchema.pick({
  RPC_URL: true,
  OPERATOR_PRIVATE_KEY: true,
  VAULT_ADDRESS: true,
  SUPABASE_URL: true,
  SUPABASE_SERVICE_ROLE_KEY: true,
  MM_ENABLED: true,
  POOL_NAME: true,
}).parse(process.env);

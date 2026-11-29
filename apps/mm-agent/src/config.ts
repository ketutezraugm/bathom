import { EnvSchema } from '@bathom/shared';

export const config = EnvSchema.pick({
  RPC_URL: true,
  OPERATOR_PRIVATE_KEY: true,
  VAULT_ADDRESS: true,
  SUPABASE_URL: true,
  SUPABASE_SERVICE_ROLE_KEY: true,
  MM_ENABLED: true,
}).parse(process.env);

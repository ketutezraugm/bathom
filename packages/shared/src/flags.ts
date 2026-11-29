import { EnvSchema } from './schemas/env';

export type FlagName =
  'DEMO_MODE_DEFAULT' | 'CHAT_ENABLED' | 'HSP_LIVE' | 'ARB_ENABLED' | 'MM_ENABLED';

export const FLAG_NAMES: readonly FlagName[] = [
  'DEMO_MODE_DEFAULT',
  'CHAT_ENABLED',
  'HSP_LIVE',
  'ARB_ENABLED',
  'MM_ENABLED',
];

/** Read at call time, so tests and runtime env changes apply; unset means off. */
export const flag = (name: FlagName): boolean => EnvSchema.shape[name].parse(process.env[name]);

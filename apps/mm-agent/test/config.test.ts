import { afterEach, describe, expect, it, vi } from 'vitest';

const ENV = {
  RPC_URL: 'https://mainnet.hsk.xyz',
  OPERATOR_PRIVATE_KEY: `0x${'11'.repeat(32)}`,
  VAULT_ADDRESS: `0x${'22'.repeat(20)}`,
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'k',
};

async function load(poolName?: string) {
  vi.resetModules();
  for (const [k, v] of Object.entries(ENV)) vi.stubEnv(k, v);
  vi.stubEnv('POOL_NAME', poolName as string);
  return (await import('../src/config')).config;
}
afterEach(() => vi.unstubAllEnvs());

describe('pool config', () => {
  it('defaults to WBTC/USDT', async () => {
    vi.resetModules();
    for (const [k, v] of Object.entries(ENV)) vi.stubEnv(k, v);
    delete process.env.POOL_NAME;
    expect((await import('../src/config')).config.POOL_NAME).toBe('WBTC/USDT');
  });

  it('selects WETH/USDT', async () => {
    expect((await load('WETH/USDT')).POOL_NAME).toBe('WETH/USDT');
  });

  it('rejects an unknown pool', async () => {
    await expect(load('DOGE/USDT')).rejects.toThrow();
  });
});

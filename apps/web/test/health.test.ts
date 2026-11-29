import { describe, expect, it } from 'vitest';
import { healthHandler } from '../app/health/handler';

const NOW = Date.parse('2026-12-01T00:10:00Z');
const base = {
  now: () => NOW,
  commit: 'abcdef1234567',
  flags: () => ({ CHAT_ENABLED: true }),
};

describe('healthHandler', () => {
  it('reports db:false but stays 200 and ok when the DB throws', async () => {
    const get = healthHandler({
      ...base,
      heartbeats: async () => {
        throw new Error('supabase down');
      },
      lastBlock: async () => 42n,
    });
    const res = await get();
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      ok: true,
      commit: 'abcdef1234567',
      db: false,
      lastBlock: '42',
      heartbeats: { 'mm-agent': null, 'pay-agent': null },
    });
  });

  it('computes heartbeat ages per agent and null when never seen', async () => {
    const get = healthHandler({
      ...base,
      heartbeats: async () => [{ agent: 'mm-agent', ts: '2026-12-01T00:09:57Z' }],
      lastBlock: async () => {
        throw new Error('rpc down');
      },
    });
    expect(await (await get()).json()).toMatchObject({
      db: true,
      lastBlock: null,
      heartbeats: { 'mm-agent': 3, 'pay-agent': null },
      flags: { CHAT_ENABLED: true },
    });
  });
});

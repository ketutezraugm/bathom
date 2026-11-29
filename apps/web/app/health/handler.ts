import { FLAG_NAMES, flag, getClient } from '@bathom/shared';
import { z } from 'zod';
import { createCache } from '../../lib/cache';
import { json } from '../../lib/chain';
import { db, must } from '../../lib/supabase';

const AGENTS = ['mm-agent', 'pay-agent'] as const;
const Rows = z.array(z.object({ agent: z.string(), ts: z.string() }));

type Deps = {
  heartbeats: () => Promise<z.input<typeof Rows>>;
  lastBlock: () => Promise<bigint>;
  commit: string;
  flags: () => Record<string, boolean>;
  now: () => number;
};

/**
 * Always HTTP 200 while the process is up: Render's health check hits /health, and a DB or
 * agent outage must not restart the web service. Degraded state goes in the body.
 */
export function healthHandler(d: Deps) {
  const cached = createCache(5_000, d.now);
  const build = async () => {
    const [rows, block] = await Promise.allSettled([d.heartbeats(), d.lastBlock()]);
    const seen = rows.status === 'fulfilled' ? Rows.parse(rows.value) : [];
    const age = (agent: string) => {
      const r = seen.find((x) => x.agent === agent);
      return r ? Math.max(0, Math.round((d.now() - Date.parse(r.ts)) / 1000)) : null;
    };
    return {
      ok: true,
      commit: d.commit,
      db: rows.status === 'fulfilled',
      lastBlock: block.status === 'fulfilled' ? block.value : null,
      heartbeats: Object.fromEntries(AGENTS.map((a) => [a, age(a)])),
      flags: d.flags(),
    };
  };
  return async () => json((await cached(build)).value);
}

export const health = healthHandler({
  heartbeats: async () => must(await db().from('heartbeats').select('agent, ts')),
  lastBlock: () => getClient().getBlockNumber(),
  commit: process.env.RENDER_GIT_COMMIT ?? 'local',
  flags: () => Object.fromEntries(FLAG_NAMES.map((n) => [n, flag(n)])),
  now: Date.now,
});

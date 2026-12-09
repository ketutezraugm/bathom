// `npx tsx --env-file=.env scripts/record-run.ts <block>` freezes the public page's data at one
// mainnet block of the live run (pool, our position, tick map, the 24 latest hourly reports with
// their payments, the 20 latest agent actions) into apps/web/lib/recorded-run.json, which demo
// mode serves as the replay.
import { writeFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { EnvSchema, POOL, getClient, readSnapshot, readTickMap } from '@bathom/shared';

const [block] = z.tuple([z.coerce.bigint()]).parse(process.argv.slice(2));
const env = EnvSchema.pick({
  VAULT_ADDRESS: true,
  SUPABASE_URL: true,
  SUPABASE_SERVICE_ROLE_KEY: true,
}).parse(process.env);

const { timestamp } = await getClient().getBlock({ blockNumber: block });
const asOf = new Date(Number(timestamp) * 1000).toISOString();
const [snapshot, ticks] = await Promise.all([
  readSnapshot({ block, vault: env.VAULT_ADDRESS }),
  readTickMap(POOL, block),
]);

const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
const rows = <T>(what: string, r: { data: T[] | null; error: { message: string } | null }) => {
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
  return r.data ?? [];
};
// Same columns and order as /api/reports and /api/feed, cut at the recorded moment.
const reports = rows(
  'hour_reports',
  await db
    .from('hour_reports')
    .select('hour_start, blocks_in_band, blocks_total, owed_usd_micros, meter_uid')
    .eq('source', 'live')
    .lte('to_block', block.toString())
    .order('hour_start', { ascending: false })
    .limit(24),
);
const pays = rows(
  'payments_public',
  await db
    .from('payments_public')
    .select('hour_start, status, hsp_tx_hash, stage')
    .eq('source', 'live')
    .in(
      'hour_start',
      reports.map((r) => r.hour_start),
    ),
);
const feed = rows(
  'actions',
  await db
    .from('actions')
    .select('id, ts, kind, reason, tx_hash, status')
    .eq('source', 'live')
    .lte('ts', asOf)
    .order('ts', { ascending: false })
    .limit(20),
);

const run = {
  snapshot: { ...snapshot, stale: false, asOf },
  ticks,
  feed,
  reports: reports.map((r) => {
    const p = pays.find((x) => x.hour_start === r.hour_start);
    return {
      ...r,
      payment: p ? { status: p.status, hsp_tx_hash: p.hsp_tx_hash, stage: p.stage } : null,
    };
  }),
};
writeFileSync(
  'apps/web/lib/recorded-run.json',
  `${JSON.stringify(run, (_, v: unknown) => (typeof v === 'bigint' ? v.toString() : v), 2)}\n`,
);
console.log(
  `recorded block ${block} (${asOf}): position ${JSON.stringify(snapshot.position, (_, v: unknown) => (typeof v === 'bigint' ? v.toString() : v))}, ${ticks.length} ticks, ${reports.length} reports, ${feed.length} actions`,
);

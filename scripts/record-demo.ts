// T40: `npx tsx --env-file=.env scripts/record-demo.ts <fromBlock> <toBlock>` records one live hour
// as data/demo-hour.json, plus data/demo-hour-paused.json (the same hour, paused from minute 2).
import { mkdirSync, writeFileSync } from 'node:fs';
import { hourAggregate, type BlockSample, type MeterTerms } from '@bathom/meter';
import { EnvSchema, TermsSchema, replayHour } from '@bathom/shared';
import { createClient } from '@supabase/supabase-js';
import type { Address } from 'viem';
import { z } from 'zod';

const [fromBlock, toBlock] = z
  .tuple([z.coerce.bigint(), z.coerce.bigint()])
  .refine(([a, b]) => a <= b, 'fromBlock must not be after toBlock')
  .parse(process.argv.slice(2));
const env = EnvSchema.pick({
  VAULT_ADDRESS: true,
  SUPABASE_URL: true,
  SUPABASE_SERVICE_ROLE_KEY: true,
}).parse(process.env);

const { data, error } = await createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
  .from('terms_history')
  .select('json')
  .order('first_seen', { ascending: false })
  .limit(1)
  .maybeSingle();
if (error) throw new Error(`terms_history: ${error.message}`);
if (!data) throw new Error('no published terms: publish them before recording an hour');
const t = TermsSchema.parse(data.json);
const terms: MeterTerms = {
  band_bps: t.band_bps,
  l_min_usd_micros: BigInt(t.l_min_usd_micros),
  price_usd_micros_per_hour: BigInt(t.price_usd_micros_per_hour),
};

const samples = await replayHour(fromBlock, toBlock, { vault: env.VAULT_ADDRESS as Address });
const PAUSE_AT = 60; // minute 2 of 2 s blocks; pause() pulls the liquidity out
const paused = samples.map((s, i): BlockSample =>
  i < PAUSE_AT ? s : { ...s, paused: true, tokenId: 0n, position: null },
);

// bigints are written as "123n" strings; the regression test revives them.
const json = (v: unknown) =>
  JSON.stringify(v, (_, x) => (typeof x === 'bigint' ? `${x}n` : x), 2) + '\n';
mkdirSync('data', { recursive: true });
for (const [file, s] of [
  ['data/demo-hour.json', samples],
  ['data/demo-hour-paused.json', paused],
] as const) {
  const expected = hourAggregate(s, terms);
  writeFileSync(file, json({ fromBlock, toBlock, terms, samples: s, expected }));
  console.log(file, `${expected.blocksInBand}/${expected.blocksTotal}`, expected.owedUsdMicros);
}

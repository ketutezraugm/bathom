import { getClient, hashkey, rpcUrl } from '@bathom/shared';
import { setTimeout as sleep } from 'node:timers/promises';
import { createWalletClient, http, type Hex } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { parseConfig } from './config';
import { createDb, createMemoryDb } from './db';
import { runHour, type HourCtx } from './hourly';
import { createJournal } from './journal';

const HOUR_MS = 3_600_000;
const SETTLE_MS = 60_000; // the hour's last block must be final before it is metered

const config = parseConfig(process.env);
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = config;
// --client runs without our database (outside clients, D20); anywhere else a missing DB env must fail loudly.
const clientMode = process.argv.includes('--client');
if (!clientMode && !(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY))
  throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required (or pass --client)');
const db =
  clientMode || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY
    ? createMemoryDb()
    : createDb(
        { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY },
        process.env.RENDER_GIT_COMMIT?.slice(0, 7) ?? 'dev',
      );
const deps: HourCtx['deps'] = {
  db,
  config,
  wallet: createWalletClient({
    account: privateKeyToAccount(config.PAYER_PRIVATE_KEY as Hex),
    chain: hashkey,
    transport: http(rpcUrl()),
  }),
  journalFile: config.JOURNAL_FILE,
  now: () => new Date(),
};

const heartbeat = async (status: string) =>
  db.writeHeartbeat({ block: await getClient().getBlockNumber(), status });

async function run(hourStart: Date): Promise<boolean> {
  const { ctx, error } = await runHour({ hourStart, deps });
  const hour = hourStart.toISOString();
  if (error) console.error(error);
  else console.log(`hour ${hour}: ${ctx.status ?? 'done'} uid=${ctx.meterUid ?? '-'}`);
  await heartbeat(error ? `error ${hour}` : `ok ${hour}`).catch(console.error);
  return !error;
}

const flag = process.argv.indexOf('--hour');
if (flag > 0) {
  const hour = new Date(process.argv[flag + 1] ?? '');
  if (Number.isNaN(hour.getTime()) || hour.getTime() % HOUR_MS !== 0)
    throw new Error('--hour needs an ISO time on the hour, e.g. 2026-12-01T10:00:00Z');
  process.exit((await run(hour)) ? 0 : 1);
}

// A crash after submit_payment leaves an open journal row; rerunning its hour polls it and links it, never re-orders.
const journal = createJournal(db, config.PINNED_TERMS_HASH, config.JOURNAL_FILE);
const resume = async () => {
  for (const rec of await journal.resumePending()) await run(new Date(rec.hourStart));
};
await resume();

const stop = new AbortController();
process.on('SIGTERM', () => stop.abort());
process.on('SIGINT', () => stop.abort());

// Each minute: meter the previous hour unless it is done (a failed hour is retried on the next tick),
// else write an idle heartbeat. ponytail: after downtime only the latest hour is picked up; older ones use --hour.
let done = 0;
while (!stop.signal.aborted) {
  const hourStart = Math.floor((Date.now() - SETTLE_MS) / HOUR_MS) * HOUR_MS - HOUR_MS;
  if (hourStart !== done) {
    if (await run(new Date(hourStart))) done = hourStart;
    // Timed-out payments stay open in the journal; pick them up once an hour, not only after a restart.
    await resume().catch(console.error);
  } else await heartbeat('idle').catch(console.error);
  await sleep(60_000, undefined, { signal: stop.signal }).catch(() => undefined);
}

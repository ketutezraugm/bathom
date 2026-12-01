import { EAS, METER_HOUR_UID, getClient, readAttestation } from '@bathom/shared';
import { parseAbiItem, type Address, type Hex } from 'viem';
import { createCache } from '../../../lib/cache';
import { json } from '../../../lib/chain';
import { db, must } from '../../../lib/supabase';

export const dynamic = 'force-dynamic';

const BLOCKS_48H = 86_400n; // 2 s blocks
const RANGE = 5_000n; // the public RPC caps getLogs at 5,000 blocks
const attested = parseAbiItem(
  'event Attested(address indexed recipient, address indexed attester, bytes32 uid, bytes32 indexed schemaUID)',
);

async function load() {
  const vault = process.env.VAULT_ADDRESS as Address | undefined;
  if (!vault) return [];
  // Our own pay-agent's reports are not outside clients; everything else for our terms hash is.
  const ours = new Set(
    must(await db().from('hour_reports').select('meter_uid').eq('source', 'live')).map((r) =>
      String(r.meter_uid).toLowerCase(),
    ),
  );
  const latest = await db()
    .from('terms_history')
    .select('terms_hash')
    .order('first_seen', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (latest.error) throw new Error(latest.error.message);
  if (!latest.data) return []; // no terms published yet, so no client can have metered us
  const hash = String(latest.data.terms_hash).toLowerCase();

  const client = getClient();
  const head = await client.getBlockNumber();
  const ranges: bigint[] = [];
  for (let from = head - BLOCKS_48H; from <= head; from += RANGE) ranges.push(from);
  const logs = (
    await Promise.all(
      ranges.map((from) =>
        client.getLogs({
          address: EAS,
          event: attested,
          args: { recipient: vault, schemaUID: METER_HOUR_UID },
          fromBlock: from,
          toBlock: from + RANGE - 1n < head ? from + RANGE - 1n : head,
        }),
      ),
    )
  ).flat();
  const views = await Promise.all(
    logs
      .map((l) => l.args.uid as Hex)
      .filter((uid) => !ours.has(uid.toLowerCase()))
      .map((uid) => readAttestation(uid)),
  );
  return views
    .filter((a) => String(a.fields.termsHash).toLowerCase() === hash)
    .sort((a, b) => b.time - a.time)
    .map((a) => ({
      uid: a.uid,
      attester: a.attester,
      time: a.time,
      from_block: String(a.fields.fromBlock),
      blocks_in_band: Number(a.fields.blocksInBand),
      blocks_total: Number(a.fields.blocksTotal),
      owed_usd_micros: String(a.fields.owedUsdMicros),
    }));
}

const cached = createCache<Awaited<ReturnType<typeof load>>>(60_000);

export async function GET() {
  try {
    return json((await cached(load)).value);
  } catch (e) {
    return json({ error: `outside-clients: ${(e as Error).message}` }, 503);
  }
}

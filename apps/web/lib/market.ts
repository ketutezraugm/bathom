import {
  EAS,
  METER_HOUR_UID,
  getClient,
  readAttestation,
  verifyTerms,
  type Terms,
} from '@bathom/shared';
import { parseAbiItem, type Hex } from 'viem';
import { createCache } from './cache';
import { db, must } from './supabase';

const BLOCKS_48H = 86_400n; // 2 s blocks
const RANGE = 5_000n; // the public RPC caps getLogs at 5,000 blocks
const attested = parseAbiItem(
  'event Attested(address indexed recipient, address indexed attester, bytes32 uid, bytes32 indexed schemaUID)',
);

export type Meter = {
  termsHash: string;
  attester: string;
  blocksInBand: number;
  blocksTotal: number;
  owedUsdMicros: string;
};
export type Reputation = {
  hours: number;
  inBand: number;
  total: number;
  owedMicros: string;
  clients: number;
};

/** Reputation per terms hash from MeterHour attestations. Owed stays a bigint-safe decimal string. */
export function aggregate(items: Meter[]): Map<string, Reputation> {
  const out = new Map<string, Reputation>();
  const who = new Map<string, Set<string>>();
  for (const m of items) {
    const k = m.termsHash.toLowerCase();
    const r = out.get(k) ?? { hours: 0, inBand: 0, total: 0, owedMicros: '0', clients: 0 };
    r.hours += 1;
    r.inBand += m.blocksInBand;
    r.total += m.blocksTotal;
    r.owedMicros = (BigInt(r.owedMicros) + BigInt(m.owedUsdMicros)).toString();
    const set = who.get(k) ?? new Set();
    set.add(m.attester.toLowerCase());
    who.set(k, set);
    r.clients = set.size;
    out.set(k, r);
  }
  return out;
}

/** Signed terms only; each is checked against its own declared signer, so a forged edit drops out. */
export async function verifiedMakers(rows: { json: unknown }[]) {
  const out: { termsHash: Hex; terms: Terms }[] = [];
  for (const { json } of rows) {
    const signer = (json as { signer?: Terms['signer'] } | null)?.signer;
    const from = (json as { valid_from?: string } | null)?.valid_from;
    if (!signer || !from) continue;
    // `now` is the document's own start: this checks authorship, not whether it is still current.
    const v = await verifyTerms(json, { allowSigner: signer, now: new Date(from) });
    if (v.ok) out.push({ termsHash: v.termsHash, terms: v.terms });
  }
  return out;
}

async function load() {
  const rows = must(
    await db().from('terms_history').select('json').eq('source', 'live').order('first_seen'),
  );
  const makers = await verifiedMakers(rows);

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
          args: { schemaUID: METER_HOUR_UID },
          fromBlock: from,
          toBlock: from + RANGE - 1n < head ? from + RANGE - 1n : head,
        }),
      ),
    )
  ).flat();
  const views = await Promise.all(logs.map((l) => readAttestation(l.args.uid as Hex)));
  const rep = aggregate(
    views.map((a) => ({
      termsHash: String(a.fields.termsHash),
      attester: a.attester,
      blocksInBand: Number(a.fields.blocksInBand),
      blocksTotal: Number(a.fields.blocksTotal),
      owedUsdMicros: String(a.fields.owedUsdMicros),
    })),
  );
  return makers.map((m) => ({
    termsHash: m.termsHash,
    terms: m.terms,
    reputation: rep.get(m.termsHash.toLowerCase()) ?? null,
  }));
}

export type Maker = Awaited<ReturnType<typeof load>>[number];

/** Shared by the page and the route so one 60 s cache serves both. */
export const market = createCache<Maker[]>(60_000);
export const loadMarket = () => market(load);

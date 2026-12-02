import { hourAggregate, METER_VERSION, type BlockSample, type HourResult } from '@bathom/meter';
import {
  Bytes32,
  hashkey,
  METER_HOUR_UID,
  readAttestation,
  replayHour,
  TermsSchema,
  termsHash,
  type AttestationView,
  type Terms,
} from '@bathom/shared';
import { createPublicClient, http, type Hex } from 'viem';
import { z } from 'zod';

const MeterFields = z.object({
  termsHash: Bytes32,
  fromBlock: z.bigint(),
  toBlock: z.bigint(),
  blocksInBand: z.number(),
  blocksTotal: z.number(),
  owedUsdMicros: z.bigint(),
  meterVersion: z.string(),
  samplesHash: Bytes32,
});

export type VerifyDeps = {
  readAttestation: (uid: Hex) => Promise<AttestationView>;
  /** Candidate terms JSON for a hash; each is checked against the attested hash. */
  fetchTerms: (hash: Hex) => Promise<unknown[]>;
  replay: (from: bigint, to: bigint, vault: Hex, rpc: string) => Promise<BlockSample[]>;
  aggregate: typeof hourAggregate;
};
export type VerifyReport = { ok: boolean; lines: string[] };

const defaults: VerifyDeps = {
  readAttestation,
  fetchTerms: fetchTermsFromWebOrDb,
  replay: (from, to, vault, rpc) =>
    replayHour(from, to, {
      vault,
      client: createPublicClient({
        chain: hashkey,
        transport: http(rpc, { batch: { batchSize: 50, wait: 5 }, retryCount: 3, timeout: 15_000 }),
      }),
    }),
  aggregate: hourAggregate,
};

async function fetchTermsFromWebOrDb(hash: Hex): Promise<unknown[]> {
  // The live site by default, so `npm run verify -- <uid>` works on a fresh clone with no .env.
  const {
    BATHOM_URL = 'https://bathom-web.onrender.com',
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
  } = process.env;
  const out: unknown[] = [];
  // Either source may be down or unset; the caller checks each candidate's hash.
  // Three tries: a redeploy can drop a request or two (seen 12-02).
  for (let i = 0; i < 3; i++) {
    const res = await fetch(`${BATHOM_URL}/api/terms`).catch(() => null);
    if (res?.ok) {
      out.push(await res.json());
      break;
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  if (SUPABASE_URL && SUPABASE_ANON_KEY) {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/terms_history?terms_hash=eq.${hash}&select=json`,
      { headers: { apikey: SUPABASE_ANON_KEY } },
    ).catch(() => null);
    if (res?.ok)
      out.push(
        ...z
          .array(z.object({ json: z.unknown() }))
          .parse(await res.json())
          .map((r) => r.json),
      );
  }
  return out;
}

const fail = (...lines: string[]): VerifyReport => ({ ok: false, lines });

export async function verifyAttestation(
  uid: Hex,
  o: { rpcs: string[]; deps?: Partial<VerifyDeps> },
): Promise<VerifyReport> {
  const d = { ...defaults, ...o.deps };
  const att = await d.readAttestation(uid);
  if (att.schema !== METER_HOUR_UID)
    return fail(`${uid} is not a MeterHour attestation (schema ${att.schema})`);
  const a = MeterFields.parse(att.fields);
  if (a.meterVersion !== METER_VERSION)
    return fail(
      `attested with meterVersion ${a.meterVersion}, this checkout is ${METER_VERSION}; check out meter ${a.meterVersion} and rerun`,
    );

  const terms = await findTerms(d, a.termsHash);
  if (!terms)
    return fail(`no terms found whose hash is ${a.termsHash} (site or database unreachable?)`);

  let samples: BlockSample[] | undefined;
  let lastErr: unknown;
  for (const rpc of o.rpcs) {
    try {
      samples = await d.replay(a.fromBlock, a.toBlock, att.recipient, rpc);
      break;
    } catch (e) {
      lastErr = e; // rate limit or outage: try the next RPC
    }
  }
  if (!samples) throw lastErr;

  const r: HourResult = d.aggregate(samples, {
    band_bps: terms.band_bps,
    l_min_usd_micros: BigInt(terms.l_min_usd_micros),
    price_usd_micros_per_hour: BigInt(terms.price_usd_micros_per_hour),
  });
  const diffs = (['blocksInBand', 'blocksTotal', 'owedUsdMicros', 'samplesHash'] as const)
    .filter((k) => r[k] !== a[k])
    .map((k) => `${k}: attested ${a[k]}, re-derived ${r[k]}`);
  const match = r.samplesHash === a.samplesHash ? 'match' : 'MISMATCH';
  return {
    ok: diffs.length === 0,
    lines: [
      `blocksInBand ${r.blocksInBand} (attested ${a.blocksInBand})  owed ${r.owedUsdMicros} micros (attested ${a.owedUsdMicros})  samplesHash ${match}`,
      ...diffs,
    ],
  };
}

async function findTerms(d: VerifyDeps, hash: Hex): Promise<Terms | undefined> {
  for (const c of await d.fetchTerms(hash)) {
    const t = TermsSchema.safeParse(c);
    if (t.success && termsHash(t.data) === hash) return t.data;
  }
}

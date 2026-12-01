import { EnvSchema, getClient } from '@bathom/shared';
import { createClient } from '@supabase/supabase-js';
import { parseAbi, type Address } from 'viem';

// T22 M1 gate: `npx tsx --env-file=.env scripts/smoke-m1.ts [baseUrl]`. Exits 1 if any check fails.
const env = EnvSchema.pick({
  VAULT_ADDRESS: true,
  SUPABASE_URL: true,
  SUPABASE_SERVICE_ROLE_KEY: true,
}).parse(process.env);
const base = process.argv[2] ?? 'https://bathom-web.onrender.com';
const vault = env.VAULT_ADDRESS as Address;
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
const client = getClient();
// The pay-agent goes quiet while it meters an hour (replay plus HSP polling); same limits as smoke.yml's 15 min.
const MAX_HEARTBEAT_S = { 'mm-agent': 30, 'pay-agent': 900 };

const checks: [string, () => Promise<string>][] = [
  [
    'vault has code and a position',
    async () => {
      if (!(await client.getCode({ address: vault }))) throw new Error('no code');
      const id = await client.readContract({
        address: vault,
        abi: parseAbi(['function tokenId() view returns (uint256)']),
        functionName: 'tokenId',
      });
      if (id === 0n) throw new Error('tokenId is 0');
      return `tokenId ${id}`;
    },
  ],
  [
    'a recentre with reason and tx',
    async () => {
      const { data, error } = await db
        .from('actions')
        .select('reason, tx_hash')
        .eq('kind', 'recentre')
        .not('tx_hash', 'is', null)
        .neq('reason', '')
        .order('ts', { ascending: false })
        .limit(1);
      if (error) throw new Error(error.message);
      if (!data[0]) throw new Error('none');
      return `${data[0].tx_hash}: ${data[0].reason}`;
    },
  ],
  [
    'an hour report with a MeterHour attestation',
    async () => {
      const { data, error } = await db
        .from('hour_reports')
        .select('hour_start, meter_uid')
        .not('meter_uid', 'is', null)
        .order('hour_start', { ascending: false })
        .limit(1);
      if (error) throw new Error(error.message);
      if (!data[0]) throw new Error('none');
      return `${data[0].hour_start} ${data[0].meter_uid}`;
    },
  ],
  [
    'heartbeats fresh (mm 30 s, pay 15 min)',
    async () => {
      const { data, error } = await db.from('heartbeats').select('agent, ts');
      if (error) throw new Error(error.message);
      const ages = (['mm-agent', 'pay-agent'] as const).map((agent) => {
        const row = data.find((r) => r.agent === agent);
        return [agent, row ? (Date.now() - Date.parse(row.ts)) / 1000 : Infinity] as const;
      });
      const text = ages.map(([a, s]) => `${a} ${s.toFixed(0)} s`).join(', ');
      if (ages.some(([a, s]) => s > MAX_HEARTBEAT_S[a])) throw new Error(text);
      return text;
    },
  ],
  [
    '/api/snapshot answers 200',
    async () => {
      const res = await fetch(`${base}/api/snapshot`);
      if (!res.ok) throw new Error(`${res.status}`);
      return `${base} ok`;
    },
  ],
];

let failed = 0;
for (const [name, run] of checks) {
  try {
    console.log(`OK   ${name}: ${await run()}`);
  } catch (e) {
    failed++;
    console.log(`FAIL ${name}: ${(e as Error).message}`);
  }
}
process.exit(failed ? 1 : 0);

// Usage: npm run client -- [--hours N] [--help]
// Runs the Bathom pay-agent with your own key against our terms; nothing is written to our database.
import { spawn } from 'node:child_process';
import { formatEther } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { z } from 'zod';
import { EnvSchema, getClient, TermsSchema, termsHash, verifyTerms } from '@bathom/shared';

const HOUR_MS = 3_600_000;
const SETTLE_MS = 60_000;
const PAGE = process.env.PAGE_URL ?? 'https://bathom-web.onrender.com';
const USAGE = `Usage: npm run client -- [--hours N]

Meters the last N full hours (default 1) against our terms and attests each on EAS (HashKey mainnet 177).
Needs in .env or the shell: PAYER_PRIVATE_KEY (yours, with a little HSK for gas), OPERATOR_ADDRESS,
VAULT_ADDRESS, TERMS_URL, PINNED_TERMS_HASH (run once without it to print the hash to pin).
HSP_LIVE stays false unless you set it; your IP needs its own HSP sheet row first.
Result appears under "Outside clients" at ${PAGE}`;

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(USAGE);
  process.exit(0);
}
const i = args.indexOf('--hours');
const hours = i < 0 ? 1 : Number(args[i + 1]);
if (!Number.isInteger(hours) || hours < 1) throw new Error('--hours needs a whole number >= 1');

const env = EnvSchema.pick({
  PAYER_PRIVATE_KEY: true,
  OPERATOR_ADDRESS: true,
  VAULT_ADDRESS: true,
  TERMS_URL: true,
}).parse(process.env);
const pinned = z.string().optional().parse(process.env.PINNED_TERMS_HASH);

// Fetch and verify our terms before anything is signed or sent.
const res = await fetch(env.TERMS_URL);
if (!res.ok) throw new Error(`terms fetch ${env.TERMS_URL}: ${res.status}`);
const terms = TermsSchema.parse(await res.json());
const hash = termsHash(terms);
console.log(`Terms hash: ${hash}`);
if (!pinned) {
  console.log('Set PINNED_TERMS_HASH to this value once you have read the terms, then run again.');
  process.exit(1);
}
const v = await verifyTerms(terms, {
  allowSigner: env.OPERATOR_ADDRESS,
  pinnedHash: pinned as `0x${string}`,
  now: new Date(),
});
if (!v.ok) throw new Error(`terms rejected: ${v.reason}`);

const payer = privateKeyToAccount(env.PAYER_PRIVATE_KEY).address;
const balance = await getClient().getBalance({ address: payer });
console.log(`Payer ${payer} holds ${formatEther(balance)} HSK`);
if (balance === 0n) throw new Error('payer has no HSK for gas');
if (process.env.HSP_LIVE !== 'true')
  console.log('HSP payment is off (HSP_LIVE=false): attestation only.');

// Supabase vars are dropped so client mode holds even if they sit in your .env.
const childEnv: NodeJS.ProcessEnv = {
  ...process.env,
  JOURNAL_FILE: process.env.JOURNAL_FILE ?? './client-journal.json',
};
delete childEnv.SUPABASE_URL;
delete childEnv.SUPABASE_SERVICE_ROLE_KEY;

const last = Math.floor((Date.now() - SETTLE_MS) / HOUR_MS) * HOUR_MS - HOUR_MS;
for (let n = hours - 1; n >= 0; n--) {
  const hour = new Date(last - n * HOUR_MS).toISOString();
  const code = await new Promise<number>((done) => {
    const child = spawn('npx', ['tsx', 'apps/pay-agent/src/index.ts', '--client', '--hour', hour], {
      env: childEnv,
      stdio: 'inherit',
      shell: true,
    });
    child.on('exit', (c) => done(c ?? 1));
  });
  if (code !== 0) process.exit(code);
}
console.log(
  `Done. Your MeterHour (uid= lines above) appears within a minute under "Outside clients" at ${PAGE}`,
);

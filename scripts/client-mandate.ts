// The client owner's mandate, signed in their browser wallet (the key never touches a script):
//   npx tsx --env-file=.env scripts/client-mandate.ts create <usdPerHour> <usdPerDay> <validUntilIso>
//     inserts it unsigned (the pay-agent refuses it until signed) and prints the hash to sign;
//   npx tsx --env-file=.env scripts/client-mandate.ts sign <id> <signature>
//     stores the signature only if it recovers to CLIENT_OWNER_ADDRESS.
import { EnvSchema, TermsSchema } from '@bathom/shared';
import { createClient } from '@supabase/supabase-js';
import type { Hex } from 'viem';
import { z } from 'zod';
import { ClientMandateSchema, mandateHash, verifyMandateSig } from '../apps/pay-agent/src/mandate';

const env = EnvSchema.pick({
  CLIENT_OWNER_ADDRESS: true,
  SUPABASE_URL: true,
  SUPABASE_SERVICE_ROLE_KEY: true,
}).parse(process.env);
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
const COLUMNS =
  'id,owner,max_usd_per_hour,max_usd_per_day,payee_allowlist,pinned_terms_hash,owner_sig,valid_until';
// Same normalisation as the pay-agent's read (apps/pay-agent/src/db.ts), so both hash the same fields.
const parse = (row: Record<string, unknown>) =>
  ClientMandateSchema.parse({
    ...row,
    id: String(row.id),
    valid_until: new Date(String(row.valid_until)).toISOString(),
  });

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'create') {
  const [perHour, perDay, validUntil] = z
    .tuple([
      z.string().regex(/^\d+(\.\d{1,6})?$/),
      z.string().regex(/^\d+(\.\d{1,6})?$/),
      z.iso.datetime(),
    ])
    .parse(args);
  const latest = await db
    .from('terms_history')
    .select('terms_hash, json')
    .order('first_seen', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (latest.error) throw new Error(`terms_history: ${latest.error.message}`);
  if (!latest.data) throw new Error('publish the terms first: the mandate pins their hash');
  const terms = TermsSchema.parse(latest.data.json);
  const { data, error } = await db
    .from('client_mandate')
    .insert({
      owner: env.CLIENT_OWNER_ADDRESS,
      max_usd_per_hour: perHour,
      max_usd_per_day: perDay,
      payee_allowlist: [terms.pay_to],
      pinned_terms_hash: latest.data.terms_hash,
      owner_sig: '0x',
      valid_until: validUntil,
    })
    .select(COLUMNS)
    .single();
  if (error) throw new Error(`client_mandate insert: ${error.message}`);
  const m = parse(data);
  console.log(
    JSON.stringify({ ...m, max_usd_per_hour: perHour, max_usd_per_day: perDay }, null, 2),
  );
  console.log(`id ${m.id}; sign this hash with personal_sign from ${env.CLIENT_OWNER_ADDRESS}:`);
  console.log(mandateHash(m));
} else if (cmd === 'sign') {
  const [id, sig] = z
    .tuple([z.string().regex(/^\d+$/), z.string().regex(/^0x[0-9a-fA-F]{130}$/)])
    .parse(args);
  const { data, error } = await db.from('client_mandate').select(COLUMNS).eq('id', id).single();
  if (error) throw new Error(`client_mandate ${id}: ${error.message}`);
  const m = { ...parse(data), owner_sig: sig as Hex };
  if (m.owner.toLowerCase() !== env.CLIENT_OWNER_ADDRESS.toLowerCase())
    throw new Error(`mandate ${id} belongs to ${m.owner}, not CLIENT_OWNER_ADDRESS`);
  if (!(await verifyMandateSig(m)))
    throw new Error('signature does not recover to the mandate owner');
  const up = await db.from('client_mandate').update({ owner_sig: sig }).eq('id', id);
  if (up.error) throw new Error(`client_mandate update: ${up.error.message}`);
  console.log(`mandate ${id} signed by ${m.owner}`);
} else
  throw new Error(
    'usage: client-mandate.ts create <usdPerHour> <usdPerDay> <validUntilIso> | sign <id> <sig>',
  );

// Usage: npx tsx --env-file=.env scripts/publish-terms.ts <terms.json>
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { privateKeyToAccount } from 'viem/accounts';
import { EnvSchema, signTerms, TermsSchema, termsHash } from '@bathom/shared';

const file = process.argv[2];
if (!file) throw new Error('usage: publish-terms.ts <terms.json>');

const env = EnvSchema.pick({
  OPERATOR_PRIVATE_KEY: true,
  SUPABASE_URL: true,
  SUPABASE_SERVICE_ROLE_KEY: true,
}).parse(process.env);

const account = privateKeyToAccount(env.OPERATOR_PRIVATE_KEY);
const unsigned = { ...JSON.parse(readFileSync(file, 'utf8')), signer: account.address };
delete unsigned.signature;
const terms = TermsSchema.parse({ ...unsigned, signature: await signTerms(unsigned, account) });
const hash = termsHash(terms);

const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
const { error } = await db
  .from('terms_history')
  .upsert({ terms_hash: hash, json: terms, signature: terms.signature, source: 'live' });
if (error) throw new Error(`terms_history upsert failed: ${error.message}`);

console.log(`termsHash ${hash}`);
console.log(JSON.stringify(terms, null, 2));

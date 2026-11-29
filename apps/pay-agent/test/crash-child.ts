// Runs the HSP flow with a file-backed journal; the parent test SIGKILLs it after the first poll.
import { privateKeyToAccount } from 'viem/accounts';
import { connectHsp } from '../src/hsp/client';
import { runHspFlow } from '../src/hsp/flow';
import { createJournal, type JournalDb } from '../src/journal';

const { url, file, payTo, hourStart, termsHash } = JSON.parse(process.argv[2] ?? '{}');
const payer = privateKeyToAccount(
  '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d',
);
// The DB dies with the process, as if unreachable; only journal.json survives.
const db: JournalDb = {
  upsertPayment: async () => {},
  readPayment: async () => null,
  pendingPayments: async () => [],
};
const client = await connectHsp(url);
await runHspFlow(
  { amountMicros: 1_500_000n, payTo, termsHash, hourStart, payer },
  createJournal(db, termsHash, file),
  { client },
);

import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { privateKeyToAccount } from 'viem/accounts';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { connectHsp, type HspClient } from '../src/hsp/client';
import { runHspFlow } from '../src/hsp/flow';
import type { HspCtx } from '../src/hsp/types';
import { createJournal, type JournalDb, type PaymentRow } from '../src/journal';
import { startMockHsp, type MockHsp } from './hsp-mock/server';

const payer = privateKeyToAccount(
  '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d',
);
const payTo = '0x00000000000000000000000000000000000000aa';
const termsHash = '0xdeadbeef';
const ctx: HspCtx = {
  amountMicros: 1_500_000n,
  payTo,
  termsHash,
  hourStart: '2026-12-01T10:00:00.000Z',
  payer,
};

function memoryDb(): JournalDb & { rows: PaymentRow[] } {
  const rows: PaymentRow[] = [];
  const key = (r: { terms_hash: string; hour_start: string }) => `${r.terms_hash}|${r.hour_start}`;
  return {
    rows,
    upsertPayment: async (r) => {
      const i = rows.findIndex((x) => key(x) === key(r));
      if (i < 0) rows.push({ ...r });
      else rows[i] = { ...rows[i], ...r };
    },
    readPayment: async (t, h) => rows.find((x) => key(x) === key({ terms_hash: t, hour_start: h })),
    pendingPayments: async (t) => rows.filter((x) => x.terms_hash === t),
  };
}

let dir: string;
let file: string;
let mock: MockHsp;
let client: HspClient;
let clock = 0;
const deps = () => ({ client, now: () => clock, sleep: async (ms: number) => void (clock += ms) });
const slowThenSafe = (_a: unknown, n: number) => ({
  status: n === 1 ? 'payment-processing' : 'payment-safe',
  payment: { tx_signature: '0xabc' },
});

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'journal-'));
  file = join(dir, 'journal.json');
  clock = Date.parse('2026-12-01T10:00:00Z');
  mock = await startMockHsp(payTo);
  client = await connectHsp(mock.url);
});
afterEach(async () => {
  await client.close();
  await mock.close();
  await rm(dir, { recursive: true, force: true });
});

describe('createJournal', () => {
  it('writes ahead of every HSP call and stores each polled status', async () => {
    const db = memoryDb();
    const journal = createJournal(db, termsHash, file);
    const events: string[] = [];
    const spy = {
      write: (rec: Parameters<typeof journal.write>[0]) => {
        events.push(`w:${rec.stage}`);
        return journal.write(rec);
      },
      read: journal.read,
    };
    const spied: HspClient = {
      callTool: (n, a, s) => {
        events.push(n);
        return client.callTool(n, a, s);
      },
      close: async () => {},
    };
    mock.handlers.query_payment = slowThenSafe;
    const out = await runHspFlow(ctx, spy, { ...deps(), client: spied });
    expect(out.outcome).toBe('payment-safe');
    const before = (tool: string, stage: string) =>
      expect(events.indexOf(`w:${stage}`)).toBeLessThan(events.indexOf(tool));
    before('prepare_payment', 'ordered');
    before('submit_payment', 'submitted');
    expect(db.rows).toHaveLength(1);
    expect(db.rows[0]).toMatchObject({
      status: 'payment-safe',
      stage: 'submitted',
      flow_id: 'flow-1',
      payment_request_id: 'pr-1',
    });
    expect(await journal.read(ctx.hourStart)).toMatchObject({ lastStatus: 'payment-safe' });
    expect(await journal.resumePending()).toEqual([]);
  });

  it('read returns the latest record, from the DB when the file is gone', async () => {
    const db = memoryDb();
    const a = createJournal(db, termsHash, file);
    const rec = { hourStart: ctx.hourStart, stage: 'ordered' as const, flowId: 'f1' };
    await a.write({ ...rec, updated: '2026-12-01T10:00:01.000Z' });
    await a.write({ ...rec, stage: 'submitted', updated: '2026-12-01T10:00:02.000Z' });
    expect((await a.read(ctx.hourStart))?.stage).toBe('submitted');
    const fresh = createJournal(db, termsHash, join(dir, 'missing.json'));
    expect(await fresh.read(ctx.hourStart)).toMatchObject({ stage: 'submitted', flowId: 'f1' });
    expect(await fresh.read('2030-01-01T00:00:00.000Z')).toBeNull();
  });

  it('prefers the file only when it is newer than the DB row', async () => {
    const db = memoryDb();
    const j = createJournal(db, termsHash, file);
    await j.write({
      hourStart: ctx.hourStart,
      stage: 'submitted',
      updated: '2026-12-01T10:00:05.000Z',
    });
    db.rows[0] = {
      ...(db.rows[0] as PaymentRow),
      stage: 'ordered',
      status: 'ordered',
      updated: '2026-12-01T10:00:09.000Z',
    };
    expect((await j.read(ctx.hourStart))?.stage).toBe('ordered');
  });

  it('fails loudly on a corrupted journal.json instead of starting over', async () => {
    await writeFile(file, '{"2026-12-01T10:00:00.000Z": {"stage": ');
    const j = createJournal(memoryDb(), termsHash, file);
    await expect(j.read(ctx.hourStart)).rejects.toThrow();
    const rec = { hourStart: ctx.hourStart, stage: 'ordered' as const, updated: 'x' };
    await expect(j.write(rec)).rejects.toThrow();
    expect(await readFile(file, 'utf8')).toContain('"stage": ');
  });

  it('S-PAY-3: a crash after submit_payment resumes by polling, with one order and one submit', async () => {
    mock.handlers.query_payment = slowThenSafe;
    const arg = JSON.stringify({ url: mock.url, file, payTo, hourStart: ctx.hourStart, termsHash });
    const child = spawn(
      process.execPath,
      ['--import', 'tsx', join(__dirname, 'crash-child.ts'), arg],
      { stdio: 'inherit' },
    );
    const exited = new Promise((r) => child.on('exit', r));
    // After its first poll (processing) the child sleeps 15 s: SIGKILL it in that window.
    for (let i = 0; mock.count('query_payment') < 1; i++) {
      if (i > 400) throw new Error('child never reached query_payment');
      await new Promise((r) => setTimeout(r, 50));
    }
    child.kill('SIGKILL');
    await exited;

    const journal = createJournal(memoryDb(), termsHash, file); // new process, empty DB
    const pending = await journal.resumePending();
    expect(pending).toHaveLength(1);
    expect(pending[0]).toMatchObject({ stage: 'submitted', flowId: 'flow-1' });
    const out = await runHspFlow(
      { ...ctx, hourStart: pending[0]?.hourStart ?? '' },
      journal,
      deps(),
    );
    expect(out.outcome).toBe('payment-safe');
    expect(mock.count('create_order')).toBe(1);
    expect(mock.count('submit_payment')).toBe(1);
    expect(mock.count('query_payment')).toBe(2);
    expect(await journal.resumePending()).toEqual([]);
  }, 30_000);
});

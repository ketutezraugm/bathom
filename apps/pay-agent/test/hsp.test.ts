import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { privateKeyToAccount } from 'viem/accounts';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HspBlocked, connectHsp, type HspClient } from '../src/hsp/client';
import { runHspFlow } from '../src/hsp/flow';
import { memoryJournal, type HspCtx } from '../src/hsp/types';
import { mockError, startMockHsp, type MockHsp } from './hsp-mock/server';

const payer = privateKeyToAccount(
  '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d',
);
const payTo = '0x00000000000000000000000000000000000000aa';
const ctx: HspCtx = {
  amountMicros: 1_500_000n,
  payTo,
  termsHash: '0xdeadbeef',
  hourStart: '2026-12-01T10:00:00Z',
  payer,
};

let mock: MockHsp;
let client: HspClient;
let clock = 0;
const deps = () => ({ client, now: () => clock, sleep: async (ms: number) => void (clock += ms) });
const names = () => mock.calls.map((c) => c.name);

beforeEach(async () => {
  clock = 0;
  mock = await startMockHsp(payTo);
  client = await connectHsp(mock.url);
});
afterEach(async () => {
  await client.close();
  await mock.close();
});

describe('runHspFlow', () => {
  it('reaches payment-safe in the expected call order', async () => {
    const journal = memoryJournal();
    const out = await runHspFlow(ctx, journal, deps());
    expect(out).toMatchObject({ outcome: 'payment-safe', flowId: 'flow-1', txHash: '0xabc' });
    expect(names()).toEqual([
      'get_chain_config',
      'create_order',
      'prepare_payment',
      'finalize_payment',
      'submit_payment',
      'query_payment',
    ]);
    expect(mock.calls[1]?.args).toMatchObject({ merchant_name: 'Bathom', pay_to: payTo });
    expect(JSON.stringify(mock.calls[1]?.args)).toContain('"value":"1.500000"');
    expect(await journal.read(ctx.hourStart)).toMatchObject({
      stage: 'submitted',
      lastStatus: 'payment-safe',
    });
  });

  it('polls every 15 s while pending', async () => {
    let n = 0;
    mock.handlers.query_payment = () => ({
      status: ++n < 3 ? 'payment-processing' : 'payment-safe',
    });
    const out = await runHspFlow(ctx, memoryJournal(), deps());
    expect(out.outcome).toBe('payment-safe');
    expect(mock.count('query_payment')).toBe(3);
    expect(clock).toBe(30_000);
  });

  it('times out after 10 minutes of pending', async () => {
    mock.handlers.query_payment = () => ({ status: 'payment-processing' });
    const out = await runHspFlow(ctx, memoryJournal(), deps());
    expect(out.outcome).toBe('payment-timeout');
    expect(clock).toBe(600_000);
  });

  it('re-prepares on quote expiry 30043, up to 3 times', async () => {
    mock.handlers.prepare_payment = (_a, n) =>
      n <= 3 ? mockError(30043, 'quote expired') : undefined; // undefined falls through to the default
    const out = await runHspFlow(ctx, memoryJournal(), deps());
    expect(out.outcome).toBe('payment-safe');
    expect(mock.count('prepare_payment')).toBe(4);
    expect(mock.count('create_order')).toBe(1);
  });

  it('fails after the 4th expired quote', async () => {
    mock.handlers.prepare_payment = () => mockError(30043, 'quote expired');
    const out = await runHspFlow(ctx, memoryJournal(), deps());
    expect(out).toMatchObject({ outcome: 'payment-failed', statusReason: 'quote kept expiring' });
    expect(mock.count('prepare_payment')).toBe(4);
    expect(mock.count('create_order')).toBe(1);
    expect(mock.count('submit_payment')).toBe(0);
  });

  it('treats payment-failed as terminal with its status_reason', async () => {
    mock.handlers.query_payment = () => ({
      status: 'payment-failed',
      status_reason: 'insufficient allowance',
    });
    const out = await runHspFlow(ctx, memoryJournal(), deps());
    expect(out).toMatchObject({
      outcome: 'payment-failed',
      statusReason: 'insufficient allowance',
    });
    expect(mock.count('query_payment')).toBe(1);
  });

  it('resumes from a journaled submitted stage without create_order', async () => {
    const journal = memoryJournal();
    await journal.write({
      hourStart: ctx.hourStart,
      stage: 'submitted',
      flowId: 'flow-9',
      paymentRequestId: 'pr-9',
      updated: 'x',
    });
    const out = await runHspFlow(ctx, journal, deps());
    expect(out).toMatchObject({ outcome: 'payment-safe', flowId: 'flow-9' });
    expect(names()).toEqual(['query_payment']);
  });

  it('resumes from a journaled ordered stage without create_order', async () => {
    const journal = memoryJournal();
    await journal.write({
      hourStart: ctx.hourStart,
      stage: 'ordered',
      flowId: 'flow-9',
      paymentRequestId: 'pr-9',
      updated: 'x',
    });
    await runHspFlow(ctx, journal, deps());
    expect(names()).not.toContain('create_order');
    expect(mock.calls[0]?.args).toMatchObject({ flow_id: 'flow-9' });
  });

  it('rejects a prepare_payment whose payee differs from ours', async () => {
    mock.handlers.prepare_payment = () => ({
      pay_to: '0x00000000000000000000000000000000000000bb',
      cart_hash: 'c',
      token_total_raw: '1',
      payment_payload: {},
      payment_mandate_contents: {},
      eip712: { domain: {}, types: {}, primaryType: 'T', message: {} },
    });
    await expect(runHspFlow(ctx, memoryJournal(), deps())).rejects.toThrow(/pay_to/);
    expect(mock.count('finalize_payment')).toBe(0);
  });
});

describe('403', () => {
  it('becomes HspBlocked, and a blocked outcome from runHspFlow', async () => {
    const http = createServer((_req, res) =>
      res
        .writeHead(403, { 'content-type': 'text/html' })
        .end('<title>Attention Required! | Cloudflare</title>'),
    );
    await new Promise<void>((r) => http.listen(0, '127.0.0.1', r));
    const url = `http://127.0.0.1:${(http.address() as AddressInfo).port}/`;
    try {
      await expect(connectHsp(url)).rejects.toBeInstanceOf(HspBlocked);
      process.env.HSP_MCP_URL = url;
      expect(await runHspFlow(ctx, memoryJournal())).toEqual({
        outcome: 'blocked',
        statusReason: 'not allowlisted',
      });
    } finally {
      delete process.env.HSP_MCP_URL;
      http.close();
    }
  });
});

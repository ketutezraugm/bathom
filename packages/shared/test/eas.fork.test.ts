import { getAddress } from 'viem';
import {
  createTestClient,
  createWalletClient,
  http,
  parseEther,
  zeroAddress,
  type Hex,
} from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { beforeAll, describe, expect, it } from 'vitest';
import { getClient } from '../src/chain/client';
import { EAS, hashkey } from '../src/chains';
import {
  attestMeterHour,
  attestPaymentLink,
  METER_HOUR_UID,
  PAYMENT_LINK_UID,
  readAttestation,
  registerSchemas,
  type MeterAttestInput,
} from '../src/eas';

const url = process.env.FORK_RPC_URL;
// Hardhat default dev account #0: a public test key, valid only on the local fork.
const DEV_KEY: Hex = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';
const VAULT = getAddress('0x00000000000000000000000000000000000000ba');

const hour: MeterAttestInput = {
  vault: VAULT,
  termsHash: `0x${'11'.repeat(32)}`,
  fromBlock: 1000n,
  toBlock: 2799n,
  blocksInBand: 1692,
  blocksTotal: 1800,
  owedUsdMicros: 940000n,
  meterVersion: '1.0.0',
  samplesHash: `0x${'22'.repeat(32)}`,
};

describe.skipIf(!url)('EAS on a mainnet fork', { timeout: 120_000 }, () => {
  const wallet = () =>
    createWalletClient({
      account: privateKeyToAccount(DEV_KEY),
      chain: hashkey,
      transport: http(url),
    });
  let lastGas = async () => 0n;

  beforeAll(() => {
    process.env.RPC_URL = url; // getClient reads it lazily
    // automine: the newest block holds the last tx
    lastGas = async () => {
      const block = await getClient().getBlock({ includeTransactions: true });
      const hash = block.transactions[0]?.hash;
      return hash ? (await getClient().getTransactionReceipt({ hash })).gasUsed : 0n;
    };
  });

  it('registers both schemas once, with the computed UIDs', async () => {
    const uids = await registerSchemas(wallet());
    expect(uids).toEqual({ meterHour: METER_HOUR_UID, paymentLink: PAYMENT_LINK_UID });
    console.log(`gas register (PaymentLink, last tx): ${await lastGas()}`);
    const head = await getClient().getBlockNumber();
    expect(await registerSchemas(wallet())).toEqual(uids);
    expect(await getClient().getBlockNumber()).toBe(head);
    console.log(`MeterHour ${uids.meterHour}\nPaymentLink ${uids.paymentLink}`);
  });

  it('attests an hour once and round-trips every field', async () => {
    const w = wallet();
    const uid = await attestMeterHour(hour, { wallet: w });
    console.log(`gas attest MeterHour: ${await lastGas()}`);
    expect(await attestMeterHour(hour, { wallet: w })).toBe(uid);

    const logs = await getClient().getLogs({
      address: EAS,
      event: {
        type: 'event',
        name: 'Attested',
        inputs: [
          { name: 'recipient', type: 'address', indexed: true },
          { name: 'attester', type: 'address', indexed: true },
          { name: 'uid', type: 'bytes32', indexed: false },
          { name: 'schemaUID', type: 'bytes32', indexed: true },
        ],
      },
      args: { recipient: VAULT, schemaUID: METER_HOUR_UID },
      fromBlock: (await getClient().getBlockNumber({ cacheTime: 0 })) - 100n,
    });
    expect(logs).toHaveLength(1);

    const a = await readAttestation(uid);
    expect(a).toMatchObject({
      uid,
      schema: METER_HOUR_UID,
      recipient: VAULT,
      refUID: `0x${'00'.repeat(32)}`,
    });
    expect(a.attester).toBe(w.account.address);
    expect(a.time).toBeGreaterThan(0);
    const fields: Record<string, unknown> = { ...hour };
    delete fields.vault;
    expect(a.fields).toEqual(fields);

    // the caller-supplied lookup wins over any chain scan
    expect(
      await attestMeterHour(hour, { wallet: w, findExisting: async () => `0x${'ab'.repeat(32)}` }),
    ).toBe(`0x${'ab'.repeat(32)}`);

    const link = {
      vault: VAULT as Hex,
      meterUID: uid,
      hspPaymentRequestId: 'pr_123',
      hspTxHash: `0x${'33'.repeat(32)}` as Hex,
      status: 'payment-safe',
    };
    const linkUid = await attestPaymentLink(link, { wallet: w });
    console.log(`gas attest PaymentLink: ${await lastGas()}`);
    expect(await attestPaymentLink(link, { wallet: w })).toBe(linkUid);
    const l = await readAttestation(linkUid);
    expect(l.refUID).toBe(uid);
    expect(l.fields).toEqual({
      meterUID: uid,
      hspPaymentRequestId: 'pr_123',
      hspTxHash: link.hspTxHash,
      status: 'payment-safe',
    });
  });

  it('lets an arbitrary fresh address attest', async () => {
    const key = generatePrivateKey();
    await createTestClient({ mode: 'hardhat', transport: http(url) }).setBalance({
      address: privateKeyToAccount(key).address,
      value: parseEther('1'),
    });
    const fresh = createWalletClient({
      account: privateKeyToAccount(key),
      chain: hashkey,
      transport: http(url),
    });
    const uid = await attestMeterHour({ ...hour, fromBlock: 5000n }, { wallet: fresh });
    expect((await readAttestation(uid)).attester).toBe(fresh.account.address);
    expect(zeroAddress).not.toBe(fresh.account.address);
  });
});

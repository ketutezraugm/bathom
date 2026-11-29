import {
  decodeAbiParameters,
  encodeAbiParameters,
  encodePacked,
  keccak256,
  parseAbi,
  parseAbiParameters,
  parseEventLogs,
  zeroAddress,
  zeroHash,
  type Address,
  type Hex,
  type WalletClient,
} from 'viem';
import { z } from 'zod';
import { getClient } from './chain/client';
import { EAS } from './chains';

export const SCHEMA_REGISTRY: Address = '0x4200000000000000000000000000000000000020';

// ARCHITECTURE 5.1 and 5.2, verbatim: the schema UID hashes these strings.
export const METER_HOUR_SCHEMA =
  'bytes32 termsHash,uint64 fromBlock,uint64 toBlock,uint32 blocksInBand,uint32 blocksTotal,uint64 owedUsdMicros,string meterVersion,bytes32 samplesHash';
export const PAYMENT_LINK_SCHEMA =
  'bytes32 meterUID,string hspPaymentRequestId,bytes32 hspTxHash,string status';

const registryAbi = parseAbi([
  'function register(string schema, address resolver, bool revocable) returns (bytes32)',
  'function getSchema(bytes32 uid) view returns ((bytes32 uid, address resolver, bool revocable, string schema))',
]);
const easAbi = parseAbi([
  'function attest((bytes32 schema, (address recipient, uint64 expirationTime, bool revocable, bytes32 refUID, bytes data, uint256 value) data) request) payable returns (bytes32)',
  'function getAttestation(bytes32 uid) view returns ((bytes32 uid, bytes32 schema, uint64 time, uint64 expirationTime, uint64 revocationTime, bytes32 refUID, address recipient, address attester, bool revocable, bytes data))',
  'event Attested(address indexed recipient, address indexed attester, bytes32 uid, bytes32 indexed schemaUID)',
]);

const SCAN_BLOCKS = 2000n;

export type MeterAttestInput = {
  vault: Address;
  termsHash: Hex;
  fromBlock: bigint;
  toBlock: bigint;
  blocksInBand: number;
  blocksTotal: number;
  owedUsdMicros: bigint;
  meterVersion: string;
  samplesHash: Hex;
};
export type PayLinkInput = {
  vault: Address;
  meterUID: Hex;
  hspPaymentRequestId: string;
  hspTxHash: Hex;
  status: string;
};
export type AttestDeps = { wallet: WalletClient; findExisting?: () => Promise<Hex | null> };

/** Schema UID as the registry computes it: no resolver, non-revocable. Same on every chain. */
export const schemaUid = (schema: string): Hex =>
  keccak256(encodePacked(['string', 'address', 'bool'], [schema, zeroAddress, false]));
export const METER_HOUR_UID = schemaUid(METER_HOUR_SCHEMA);
export const PAYMENT_LINK_UID = schemaUid(PAYMENT_LINK_SCHEMA);

const meterParams = parseAbiParameters(METER_HOUR_SCHEMA);
const linkParams = parseAbiParameters(PAYMENT_LINK_SCHEMA);

export const Bytes32 = z
  .string()
  .regex(/^0x[0-9a-fA-F]{64}$/, 'expected bytes32') as z.ZodType<Hex>;

function signer(wallet: WalletClient) {
  if (!wallet.account) throw new Error('EAS: wallet has no account');
  return wallet.account;
}

export async function registerSchemas(
  wallet: WalletClient,
): Promise<{ meterHour: Hex; paymentLink: Hex }> {
  const client = getClient();
  for (const schema of [METER_HOUR_SCHEMA, PAYMENT_LINK_SCHEMA]) {
    const { uid } = await client.readContract({
      address: SCHEMA_REGISTRY,
      abi: registryAbi,
      functionName: 'getSchema',
      args: [schemaUid(schema)],
    });
    if (uid !== zeroHash) continue;
    const hash = await wallet.writeContract({
      address: SCHEMA_REGISTRY,
      abi: registryAbi,
      functionName: 'register',
      args: [schema, zeroAddress, false],
      account: signer(wallet),
      chain: wallet.chain,
    });
    const receipt = await client.waitForTransactionReceipt({ hash });
    if (receipt.status !== 'success') throw new Error(`EAS: register tx ${hash} reverted`);
  }
  return { meterHour: METER_HOUR_UID, paymentLink: PAYMENT_LINK_UID };
}

async function attestOnce(
  schemaUID: Hex,
  recipient: Address,
  refUID: Hex,
  data: Hex,
  isSame: (data: Hex) => boolean,
  deps: AttestDeps,
): Promise<Hex> {
  const known = await deps.findExisting?.();
  if (known) return known;

  const client = getClient();
  const account = signer(deps.wallet);
  const head = await client.getBlockNumber({ cacheTime: 0 }); // the default cache can hide a block we just mined
  const logs = await client.getLogs({
    address: EAS,
    event: easAbi[2],
    args: { recipient, attester: account.address, schemaUID },
    fromBlock: head > SCAN_BLOCKS ? head - SCAN_BLOCKS : 0n,
    toBlock: head,
  });
  for (const { args } of logs) {
    const a = await client.readContract({
      address: EAS,
      abi: easAbi,
      functionName: 'getAttestation',
      args: [args.uid ?? zeroHash],
    });
    if (isSame(a.data)) return a.uid;
  }

  const hash = await deps.wallet.writeContract({
    address: EAS,
    abi: easAbi,
    functionName: 'attest',
    args: [
      {
        schema: schemaUID,
        data: { recipient, expirationTime: 0n, revocable: false, refUID, data, value: 0n },
      },
    ],
    account,
    chain: deps.wallet.chain,
  });
  const receipt = await client.waitForTransactionReceipt({ hash });
  if (receipt.status !== 'success') throw new Error(`EAS: attest tx ${hash} reverted`);
  const [attested] = parseEventLogs({ abi: easAbi, eventName: 'Attested', logs: receipt.logs });
  if (!attested) throw new Error(`EAS: no Attested event in ${hash}`);
  return attested.args.uid;
}

export function attestMeterHour(r: MeterAttestInput, deps: AttestDeps): Promise<Hex> {
  const data = encodeAbiParameters(meterParams, [
    r.termsHash,
    r.fromBlock,
    r.toBlock,
    r.blocksInBand,
    r.blocksTotal,
    r.owedUsdMicros,
    r.meterVersion,
    r.samplesHash,
  ]);
  const same = (d: Hex) => {
    const [termsHash, fromBlock] = decodeAbiParameters(meterParams, d);
    return termsHash === r.termsHash && fromBlock === r.fromBlock;
  };
  return attestOnce(METER_HOUR_UID, r.vault, zeroHash, data, same, deps);
}

export function attestPaymentLink(i: PayLinkInput, deps: AttestDeps): Promise<Hex> {
  const data = encodeAbiParameters(linkParams, [
    i.meterUID,
    i.hspPaymentRequestId,
    i.hspTxHash,
    i.status,
  ]);
  const same = (d: Hex) => decodeAbiParameters(linkParams, d)[0] === i.meterUID;
  return attestOnce(PAYMENT_LINK_UID, i.vault, i.meterUID, data, same, deps);
}

export type AttestationView = {
  uid: Hex;
  schema: Hex;
  attester: Address;
  recipient: Address;
  refUID: Hex;
  time: number;
  fields: Record<string, unknown>;
};

/** Decoded fields of a MeterHour or PaymentLink attestation; throws on any other schema. */
export async function readAttestation(uid: Hex): Promise<AttestationView> {
  const a = await getClient().readContract({
    address: EAS,
    abi: easAbi,
    functionName: 'getAttestation',
    args: [Bytes32.parse(uid)],
  });
  if (a.uid === zeroHash) throw new Error(`EAS: attestation ${uid} not found`);
  const params =
    a.schema === METER_HOUR_UID ? meterParams : a.schema === PAYMENT_LINK_UID ? linkParams : null;
  if (!params) throw new Error(`EAS: ${uid} has unknown schema ${a.schema}`);
  const values = decodeAbiParameters(params, a.data);
  return {
    uid: a.uid,
    schema: a.schema,
    attester: a.attester,
    recipient: a.recipient,
    refUID: a.refUID,
    time: Number(a.time),
    fields: Object.fromEntries(params.map((p, n) => [p.name, values[n]])),
  };
}

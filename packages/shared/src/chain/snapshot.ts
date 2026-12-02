import { parseAbi, type Address } from 'viem';
import { APRO_BTC_USD, aproAbi } from '../abi/apro';
import { multicallAbi } from '../abi/multicall';
import { npmAbi } from '../abi/npm';
import { poolAbi } from '../abi/pool';
import { NPM, POOLS, hashkey, type PoolName } from '../chains';
import { getClient } from './client';

const MC3 = hashkey.contracts.multicall3.address;
const TWAP_WINDOW = 1800;
const vaultAbi = parseAbi([
  'function tokenId() view returns (uint256)',
  'function paused() view returns (bool)',
]);

// Measured 2026-11-29, mainnet.hsk.xyz, median of 5 (snapshot incl. APRO call): 79 ms without observe, 68 ms with; under 400 ms.
export const OBSERVE_EVERY_N = 1;

export type Snapshot = {
  block: bigint;
  sqrtPriceX96: bigint;
  tick: number;
  liquidity: bigint;
  /** TWAP tick over the last 1800 s, rounded toward -inf; null if observe failed. */
  referenceTick: number | null;
  vault: { tokenId: bigint; paused: boolean } | null;
  position: { tickLower: number; tickUpper: number; liquidity: bigint } | null;
  /** APRO BTC/USD, 8 decimals; null when the EOA read fails. */
  apro: { answer: bigint; updatedAt: bigint } | null;
};

type Res = { status: 'success'; result: unknown } | { status: 'failure'; error: Error };
const opt = <T>(x: Res | undefined): T | undefined =>
  x?.status === 'success' ? (x.result as T) : undefined;
function need<T>(x: Res | undefined, what: string): T {
  const v = opt<T>(x);
  if (v === undefined)
    throw new Error(
      `snapshot: ${what} read failed${x?.status === 'failure' ? `: ${x.error.message}` : ''}`,
    );
  return v;
}

const meanTick = (delta: bigint): number => {
  const q = delta / BigInt(TWAP_WINDOW);
  return Number(delta < 0n && delta % BigInt(TWAP_WINDOW) !== 0n ? q - 1n : q);
};

export async function readSnapshot(
  opts: { block?: bigint; vault?: Address; withObserve?: boolean; pool?: PoolName } = {},
): Promise<Snapshot> {
  const client = getClient();
  const { block, vault, withObserve = true } = opts;
  const { address, apro: hasApro } = POOLS[opts.pool ?? 'WBTC/USDT'];
  const pool = { address, abi: poolAbi } as const;
  // Positional: Res indices below follow this order. Cast because the list is built dynamically.
  const contracts = [
    { address: MC3, abi: multicallAbi, functionName: 'getBlockNumber' },
    { ...pool, functionName: 'slot0' },
    { ...pool, functionName: 'liquidity' },
    ...(withObserve ? [{ ...pool, functionName: 'observe', args: [[TWAP_WINDOW, 0]] }] : []),
    ...(vault
      ? [
          { address: vault, abi: vaultAbi, functionName: 'tokenId' },
          { address: vault, abi: vaultAbi, functionName: 'paused' },
        ]
      : []),
  ];
  const [raw, apro] = await Promise.all([
    client.multicall({
      multicallAddress: MC3,
      blockNumber: block,
      allowFailure: true,
      contracts: contracts as never,
    }),
    // APRO rejects contract callers, so it is a plain eth_call beside the multicall.
    hasApro
      ? client
          .readContract({
            address: APRO_BTC_USD,
            abi: aproAbi,
            functionName: 'latestRoundData',
            blockNumber: block,
          })
          .catch(() => null)
      : null,
  ]);

  const r = raw as unknown as Res[];
  const slot0 = need<readonly [bigint, number]>(r[1], 'slot0');
  const liquidity = need<bigint>(r[2], 'liquidity');
  const obs = withObserve ? opt<readonly [readonly bigint[], readonly bigint[]]>(r[3]) : undefined;
  const vaultAt = withObserve ? 4 : 3;
  const tokenId = vault ? need<bigint>(r[vaultAt], 'vault tokenId') : undefined;
  const paused = vault ? need<boolean>(r[vaultAt + 1], 'vault paused') : undefined;
  const blockNumber = need<bigint>(r[0], 'getBlockNumber');

  // Second round only once a position exists.
  const pos = tokenId
    ? await client.readContract({
        address: NPM,
        abi: npmAbi,
        functionName: 'positions',
        args: [tokenId],
        blockNumber,
      })
    : undefined;

  return {
    block: blockNumber,
    sqrtPriceX96: slot0[0],
    tick: slot0[1],
    liquidity,
    referenceTick: obs ? meanTick((obs[0][1] ?? 0n) - (obs[0][0] ?? 0n)) : null,
    vault: tokenId === undefined || paused === undefined ? null : { tokenId, paused },
    position: pos ? { tickLower: pos[5], tickUpper: pos[6], liquidity: pos[7] } : null,
    apro: apro ? { answer: apro[1], updatedAt: apro[3] } : null,
  };
}

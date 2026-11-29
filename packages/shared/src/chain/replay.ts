/* eslint-disable @typescript-eslint/no-non-null-assertion -- arrays are sized by construction */
import type { BlockSample, Position } from '@bathom/meter';
import {
  createPublicClient,
  http,
  parseAbi,
  type Address,
  type Hex,
  type PublicClient,
} from 'viem';
import { npmAbi } from '../abi/npm';
import { poolAbi } from '../abi/pool';
import { NPM, POOL, hashkey } from '../chains';
import { EnvSchema } from '../schemas/env';

const CHUNK = 5_000n;
const WINDOW = 1800;
const PARALLEL = 200;

const poolEvents = parseAbi([
  'event Swap(address indexed sender, address indexed recipient, int256 amount0, int256 amount1, uint160 sqrtPriceX96, uint128 liquidity, int24 tick)',
  'event Mint(address sender, address indexed owner, int24 indexed tickLower, int24 indexed tickUpper, uint128 amount, uint256 amount0, uint256 amount1)',
  'event Burn(address indexed owner, int24 indexed tickLower, int24 indexed tickUpper, uint128 amount, uint256 amount0, uint256 amount1)',
]);
const transfer = npmAbi.find((x) => x.type === 'event' && x.name === 'Transfer')!;
const vaultAbi = parseAbi([
  'function tokenId() view returns (uint256)',
  'function paused() view returns (bool)',
]);

// The node rejects JSON-RPC batches over ~50 and rate-limits per HTTP request (error 1015 after a few
// thousand), so replay batches its thousands of calls. Own client: the shared one does not batch.
export function batchClient(): PublicClient {
  return createPublicClient({
    chain: hashkey,
    transport: http(EnvSchema.shape.RPC_URL.parse(process.env.RPC_URL), {
      batch: { batchSize: 50, wait: 5 },
      retryCount: 3,
      retryDelay: 200,
      timeout: 15_000,
      onFetchRequest: () => void requests++,
    }),
  });
}
let requests = 0;
/** HTTP requests sent by the default replay client (batches count once). */
export const replayRequests = (): number => requests;

// Raw batches: viem batching was slower. The node's token bucket (~200 items burst, ~27 items/s after, 429 beyond) sets the floor of about 60 s per hour of hashes.
async function blockHeads(blocks: bigint[]): Promise<{ hash: Hex; timestamp: Hex }[]> {
  const url = EnvSchema.shape.RPC_URL.parse(process.env.RPC_URL);
  const groups: bigint[][] = [];
  for (let i = 0; i < blocks.length; i += 50) groups.push(blocks.slice(i, i + 50));
  const out = await parallel(
    groups,
    async (g) => {
      for (let attempt = 0; ; attempt++) {
        requests++;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(
            g.map((b, id) => ({
              jsonrpc: '2.0',
              id,
              method: 'eth_getBlockByNumber',
              params: [`0x${b.toString(16)}`, false],
            })),
          ),
        });
        const rows = res.ok
          ? ((await res.json()) as { id: number; result?: { hash: Hex; timestamp: Hex } }[])
          : null;
        if (Array.isArray(rows) && rows.length === g.length && rows.every((r) => r.result)) {
          return rows.sort((a, b) => a.id - b.id).map((r) => r.result!);
        }
        if (attempt === 100)
          throw new Error(`block batch ${g[0]}..${g.at(-1)} failed (http ${res.status})`);
        await new Promise((r) => setTimeout(r, 400));
      }
    },
    1,
  );
  return out.flat();
}

/** Any RPC failure during a replay; carries the range so the caller can retry it. Never partial. */
export class IncompleteReplay extends Error {
  constructor(
    readonly from: bigint,
    readonly to: bigint,
    cause: unknown,
  ) {
    super(`replay incomplete for blocks ${from}..${to}: ${(cause as Error)?.message ?? cause}`, {
      cause,
    });
  }
}

type Vault = { tokenId: bigint; paused: boolean; position: Position | null };
type Pool = { sqrtPriceX96: bigint; tick: number; liquidity: bigint };
type PoolLog = {
  eventName: 'Swap' | 'Mint' | 'Burn';
  blockNumber: bigint;
  args: {
    sqrtPriceX96: bigint;
    tick: number;
    liquidity: bigint;
    amount: bigint;
    tickLower: number;
    tickUpper: number;
  };
};

// Same rounding as readSnapshot: mean tick over the window, toward -inf.
const meanTick = (delta: bigint): number => {
  const q = delta / BigInt(WINDOW);
  return Number(delta < 0n && delta % BigInt(WINDOW) !== 0n ? q - 1n : q);
};

async function parallel<T, R>(
  items: T[],
  fn: (x: T) => Promise<R>,
  width = PARALLEL,
): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(width, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]!);
      }
    }),
  );
  return out;
}

/**
 * One sample per block, fromBlock..toBlock inclusive. Pool and vault state are rebuilt from logs;
 * the reference tick is archive `observe([1800,0])` per block, because the TWAP interpolates
 * between pool observations and Swap logs alone cannot reproduce it exactly.
 */
export async function replayHour(
  fromBlock: bigint,
  toBlock: bigint,
  opts: { vault?: Address; client?: PublicClient } = {},
): Promise<BlockSample[]> {
  try {
    return await replay(opts.client ?? batchClient(), fromBlock, toBlock, opts.vault);
  } catch (e) {
    throw new IncompleteReplay(fromBlock, toBlock, e);
  }
}

async function replay(client: PublicClient, from: bigint, to: bigint, vault?: Address) {
  const start = from - 1n;
  const read = <T>(
    address: Address,
    abi: unknown,
    functionName: string,
    blockNumber: bigint,
    args?: unknown[],
  ) =>
    client.readContract({ address, abi, functionName, args, blockNumber } as never) as Promise<T>;

  const readVault = async (block: bigint): Promise<Vault> => {
    const [tokenId, paused] = await Promise.all([
      read<bigint>(vault!, vaultAbi, 'tokenId', block),
      read<boolean>(vault!, vaultAbi, 'paused', block),
    ]);
    if (!tokenId) return { tokenId, paused, position: null };
    const p = await read<readonly [bigint, string, string, string, number, number, number, bigint]>(
      NPM,
      npmAbi,
      'positions',
      block,
      [tokenId],
    );
    return { tokenId, paused, position: { tickLower: p[5], tickUpper: p[6], liquidity: p[7] } };
  };

  const chunks: [bigint, bigint][] = [];
  for (let a = from; a <= to; a += CHUNK)
    chunks.push([a, a + CHUNK - 1n < to ? a + CHUNK - 1n : to]);

  // getLogs returns events ordered by (blockNumber, logIndex).
  const poolLogs = (
    await Promise.all(
      chunks.map(([fromBlock, toBlock]) =>
        client.getLogs({ address: POOL, events: poolEvents, fromBlock, toBlock }),
      ),
    )
  ).flat() as unknown as PoolLog[];

  // Vault logs only mark where to look. State is read at those blocks and any segment whose ends
  // differ is bisected, so a change with no log (unpause) is still found at its exact block.
  const vaultAt = new Map<bigint, Vault>();
  let vaultNow: Vault = { tokenId: 0n, paused: false, position: null };
  if (vault) {
    vaultNow = await readVault(start);
    const lists = await Promise.all(
      chunks.flatMap(([fromBlock, toBlock]) => [
        client.getLogs({ address: vault, fromBlock, toBlock }),
        client.getLogs({
          address: NPM,
          event: transfer,
          args: { from: vault },
          fromBlock,
          toBlock,
        }),
        client.getLogs({ address: NPM, event: transfer, args: { to: vault }, fromBlock, toBlock }),
      ]),
    );
    const marks = [...new Set([to, ...lists.flat().map((l) => l.blockNumber)])].sort((x, y) =>
      x < y ? -1 : 1,
    );
    const key = (v: Vault) => JSON.stringify(v, (_, x) => (typeof x === 'bigint' ? `${x}` : x));
    const find = async (a: bigint, sa: Vault, b: bigint, sb: Vault): Promise<void> => {
      if (key(sa) === key(sb)) return;
      if (b === a + 1n) return void vaultAt.set(b, sb);
      const m = (a + b) / 2n;
      const sm = await readVault(m);
      await find(a, sa, m, sm);
      await find(m, sm, b, sb);
    };
    const states = await parallel(marks, readVault);
    let prev: [bigint, Vault] = [start, vaultNow];
    for (const [i, b] of marks.entries()) {
      await find(prev[0], prev[1], b, states[i]!);
      prev = [b, states[i]!];
    }
  }

  // k = 0 is block `start`; k >= 1 are the sampled blocks.
  const blocks: bigint[] = [];
  for (let b = start; b <= to; b++) blocks.push(b);
  const heads = await blockHeads(blocks);
  const ts = heads.map((h) => Number(h.timestamp));

  const [s, liquidity] = await Promise.all([
    read<readonly [bigint, number]>(POOL, poolAbi, 'slot0', start),
    read<bigint>(POOL, poolAbi, 'liquidity', start),
  ]);
  let pool: Pool = { sqrtPriceX96: s[0], tick: s[1], liquidity };
  const pools: Pool[] = [pool];
  let ev = 0;
  for (const blockNumber of blocks.slice(1)) {
    for (; poolLogs[ev]?.blockNumber === blockNumber; ev++) {
      const { eventName, args } = poolLogs[ev]!;
      if (eventName === 'Swap') {
        pool = { sqrtPriceX96: args.sqrtPriceX96, tick: args.tick, liquidity: args.liquidity };
      } else if (args.tickLower <= pool.tick && pool.tick < args.tickUpper) {
        pool = {
          ...pool,
          liquidity: pool.liquidity + (eventName === 'Mint' ? args.amount : -args.amount),
        };
      }
    }
    pools.push(pool);
  }

  // Reference tick, rebuilt from the replayed ticks. Tick only moves in Swap blocks, and every such
  // block writes a pool observation, so tickCumulative is piecewise linear in time and exact:
  // cum(t) = cum[k] + tick[k] * (t - ts[k]) for the last block k with ts[k] <= t. The one archive
  // `observe` at `start` anchors it and supplies cum(t) for t before `start`. A per-block archive
  // observe was the first design; the node's eth_call rate limit (429) made 1,800 of them unusable.
  const ago = (t: number) => ts[0]! - t; // seconds before `start`
  const past = [
    ...new Set(
      ts
        .map((x) => ago(x - WINDOW))
        .filter((a) => a > 0)
        .concat(0),
    ),
  ];
  const parts = Array.from({ length: Math.ceil(past.length / 400) }, (_, i) =>
    past.slice(i * 400, i * 400 + 400),
  );
  const cumBefore = new Map<number, bigint>();
  for (const [i, r] of (
    await Promise.all(
      parts.map((a) => read<[readonly bigint[]]>(POOL, poolAbi, 'observe', start, [a])),
    )
  ).entries())
    r[0].forEach((c, j) => cumBefore.set(parts[i]![j]!, c));

  const cum: bigint[] = [cumBefore.get(0)!];
  for (let k = 1; k < ts.length; k++)
    cum.push(cum[k - 1]! + BigInt(pools[k - 1]!.tick) * BigInt(ts[k]! - ts[k - 1]!));
  const cumAt = (t: number, upTo: number): bigint => {
    if (t < ts[0]!) return cumBefore.get(ago(t))!;
    let k = upTo; // t <= ts[upTo]; walk back to the last block at or before t
    while (ts[k]! > t) k--;
    return cum[k]! + BigInt(pools[k]!.tick) * BigInt(t - ts[k]!);
  };

  return blocks.slice(1).map((blockNumber, i) => {
    const k = i + 1;
    vaultNow = vaultAt.get(blockNumber) ?? vaultNow;
    return {
      blockNumber,
      blockHash: heads[k]!.hash as Hex,
      ...pools[k]!,
      refTick: meanTick(cum[k]! - cumAt(ts[k]! - WINDOW, k)),
      ...vaultNow,
    };
  });
}

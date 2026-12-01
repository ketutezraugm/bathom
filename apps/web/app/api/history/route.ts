import { POOL, getClient, readSnapshot, readTickMap } from '@bathom/shared';
import { liquidityForAmounts, sqrtRatioAtTick } from '@bathom/meter';
import { parseAbiItem, type Address } from 'viem';
import { createCache } from '../../../lib/cache';
import { json } from '../../../lib/chain';
import {
  buildHistory,
  type Band,
  type BandEvent,
  type LiquidityEvent,
  type SwapEvent,
} from '../../../lib/history';
import { poolState } from '../../../lib/impact-client';

export const dynamic = 'force-dynamic';

const COLS = 72;
const COL_BLOCKS = 600n; // 20 min of 2 s blocks
const RANGE = 5_000n; // the public RPC caps getLogs at 5,000 blocks

const poolEvents = [
  parseAbiItem(
    'event Mint(address sender, address indexed owner, int24 indexed tickLower, int24 indexed tickUpper, uint128 amount, uint256 amount0, uint256 amount1)',
  ),
  parseAbiItem(
    'event Burn(address indexed owner, int24 indexed tickLower, int24 indexed tickUpper, uint128 amount, uint256 amount0, uint256 amount1)',
  ),
  parseAbiItem(
    'event Swap(address indexed sender, address indexed recipient, int256 amount0, int256 amount1, uint160 sqrtPriceX96, uint128 liquidity, int24 tick)',
  ),
] as const;
const vaultEvents = [
  parseAbiItem(
    'event Rebalanced(uint256 tokenId, int24 lo, int24 hi, uint256 a0, uint256 a1, bytes32 reasonHash)',
  ),
  parseAbiItem('event Tripped(address caller, uint256 value, uint256 hwm)'),
  parseAbiItem('event VaultPaused(address by)'),
] as const;

async function load() {
  const vault = (process.env.VAULT_ADDRESS || undefined) as Address | undefined;
  const client = getClient();
  const snap = await readSnapshot({ vault, withObserve: false });
  const head = snap.block;
  const ends = Array.from({ length: COLS }, (_, c) => head - BigInt(COLS - 1 - c) * COL_BLOCKS);
  const first = ends[0] as bigint;
  const now = poolState(snap);

  const ranges: bigint[] = [];
  for (let from = first - COL_BLOCKS; from <= head; from += RANGE) ranges.push(from);
  const span = (from: bigint) => ({
    fromBlock: from,
    toBlock: from + RANGE - 1n < head ? from + RANGE - 1n : head,
  });
  const [ticks, poolLogs, vaultLogs, atStart] = await Promise.all([
    readTickMap(POOL, head),
    Promise.all(
      ranges.map((from) =>
        client.getLogs({ address: POOL, events: poolEvents, strict: true, ...span(from) }),
      ),
    ),
    vault
      ? Promise.all(
          ranges.map((from) =>
            client.getLogs({ address: vault, events: vaultEvents, strict: true, ...span(from) }),
          ),
        )
      : [],
    readSnapshot({ vault, block: first, withObserve: false }),
  ]);

  const liquidity: LiquidityEvent[] = [];
  const swaps: SwapEvent[] = [];
  for (const l of poolLogs.flat()) {
    if (l.eventName === 'Swap')
      swaps.push({ block: l.blockNumber, sqrtPriceX96: l.args.sqrtPriceX96 });
    else {
      const { tickLower, tickUpper, amount } = l.args;
      liquidity.push({
        block: l.blockNumber,
        tickLower,
        tickUpper,
        amount: l.eventName === 'Mint' ? amount : -amount,
      });
    }
  }

  // Our liquidity is the held position's; once it is out, the amounts the vault minted stand in.
  const startPos = atStart.position;
  const band: BandEvent[] = [
    {
      block: 0n,
      range: startPos?.liquidity
        ? { lo: startPos.tickLower, hi: startPos.tickUpper, liquidity: startPos.liquidity }
        : null,
    },
  ];
  for (const l of vaultLogs.flat()) {
    if (l.blockNumber <= first) continue; // the start snapshot already covers these
    let range: Band | null = null;
    if (l.eventName === 'Rebalanced') {
      const { lo, hi, a0, a1 } = l.args;
      range = {
        lo,
        hi,
        liquidity:
          snap.position?.liquidity ??
          liquidityForAmounts(snap.sqrtPriceX96, sqrtRatioAtTick(lo), sqrtRatioAtTick(hi), a0, a1),
      };
    }
    band.push({ block: l.blockNumber, range });
  }

  const h = buildHistory({
    now,
    ticks,
    ends,
    liquidity,
    swaps,
    band,
    startSqrtPriceX96: atStart.sqrtPriceX96,
  });
  const to = Date.now();
  return {
    columns: h.columns,
    without: h.without,
    from: new Date(to - 24 * 3.6e6).toISOString(),
    to: new Date(to).toISOString(),
    priceNow: h.price,
    hasBand: band.some((b) => b.range),
  };
}

const history = createCache<Awaited<ReturnType<typeof load>>>(300_000);

export async function GET() {
  try {
    return json((await history(load)).value);
  } catch (e) {
    return json({ error: `history unavailable: ${(e as Error).message}` }, 503);
  }
}

import type { Hex } from 'viem';

export type { PoolState, TickInfo } from './v3math';

// Our NPM position in the pool; liquidity is the on-chain uint128.
export type Position = { tickLower: number; tickUpper: number; liquidity: bigint };

// Everything the meter reads for one block (ARCHITECTURE 7.1).
export type BlockSample = {
  blockNumber: bigint;
  blockHash: Hex;
  sqrtPriceX96: bigint;
  tick: number;
  liquidity: bigint;
  refTick: number; // TWAP tick, the band centre
  tokenId: bigint; // 0 = vault holds no position
  paused: boolean;
  position: Position | null;
};

export type MeterTerms = {
  band_bps: number;
  l_min_usd_micros: bigint;
  price_usd_micros_per_hour: bigint;
};

export type HourResult = {
  blocksInBand: number;
  blocksTotal: number;
  owedUsdMicros: bigint;
  samplesHash: Hex;
  meterVersion: string;
};

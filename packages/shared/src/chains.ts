import { defineChain, type Address } from 'viem';

export const hashkey = defineChain({
  id: 177,
  name: 'HashKey Chain',
  nativeCurrency: { name: 'HSK', symbol: 'HSK', decimals: 18 },
  rpcUrls: { default: { http: ['https://mainnet.hsk.xyz'] } },
  blockExplorers: { default: { name: 'Blockscout', url: 'https://hsk.blockscout.com' } },
  contracts: { multicall3: { address: '0xcA11bde05977b3631167028862bE2a173976CA11' } },
});

export const POOL: Address = '0xd9EA2cE468957Ba49cCC38C4758Ed6ecD561449A';
export const NPM: Address = '0xDF0A9b833Db0E4CeEa103A4408f3B68e7FC0cad5';
export const SWAP_ROUTER: Address = '0x2c16f75b95Cf1390c328aB70e2CEE7f4b80bD8F3';
export const EAS: Address = '0x4200000000000000000000000000000000000021';
export const BLOCK_TIME_S = 2;
export const MERCHANT_NAME = 'Bathom';

// Mirrors the vault's hard ceilings; setMandate reverts BadMandate above these.
export const CEILINGS = { maxWidthTicks: 1000, maxNotionalUsd: 1000_000000n } as const;

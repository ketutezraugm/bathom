import { parseAbi, type Address } from 'viem';

// APRO BTC/USD on HashKey mainnet: 2% deviation, 24 h heartbeat (docs.apro.com/en/data-push/price-feed-contract).
// Address from the docs.
export const APRO_BTC_USD: Address = '0x204ED500ab56A2E19B051561258E3A45c850360F';
export const APRO_DECIMALS = 8; // verified for the HSK feed (ASSUMPTIONS); same product line

// Reverts "No access" when called from a contract, so read it with its own eth_call.
export const aproAbi = parseAbi([
  'function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)',
  'function decimals() view returns (uint8)',
]);

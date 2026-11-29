import { parseAbi } from 'viem';

export const multicallAbi = parseAbi([
  'function getBlockNumber() view returns (uint256 blockNumber)',
]);

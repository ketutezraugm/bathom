require('@nomicfoundation/hardhat-toolbox');

// Pinned so the fork state is deterministic and cached between runs.
const FORK_BLOCK = Number(process.env.FORK_BLOCK || 30793800);

module.exports = {
  solidity: {
    version: '0.8.39',
    settings: { evmVersion: 'cancun', optimizer: { enabled: true, runs: 200 } },
  },
  networks: {
    hardhat: {
      chainId: 177,
      hardfork: 'cancun',
      chains: { 177: { hardforkHistory: { cancun: 0 } } },
      forking: { url: 'https://mainnet.hsk.xyz', blockNumber: FORK_BLOCK },
    },
  },
  mocha: { timeout: 300000 },
};

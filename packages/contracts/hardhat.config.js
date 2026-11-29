require('@nomicfoundation/hardhat-toolbox');
const fs = require('fs');
const path = require('path');

const envFile = path.join(__dirname, '../../.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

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
    localhost: { url: 'http://127.0.0.1:8545' },
    hashkey: {
      url: process.env.RPC_URL || 'https://mainnet.hsk.xyz',
      chainId: 177,
      accounts: process.env.OPERATOR_PRIVATE_KEY ? [process.env.OPERATOR_PRIVATE_KEY] : [],
    },
  },
  etherscan: {
    apiKey: { hashkey: 'blockscout' }, // Blockscout ignores the key
    customChains: [
      {
        network: 'hashkey',
        chainId: 177,
        urls: {
          apiURL: process.env.BLOCKSCOUT_API_URL || 'https://hsk.blockscout.com/api',
          browserURL: 'https://hsk.blockscout.com',
        },
      },
    ],
  },
  mocha: { timeout: 300000 },
};

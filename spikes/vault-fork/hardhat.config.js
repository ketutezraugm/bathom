require("@nomicfoundation/hardhat-toolbox");
module.exports = {
  solidity: { version: "0.8.26", settings: { evmVersion: "cancun", optimizer: { enabled: true, runs: 200 } } },
  networks: { hardhat: { chainId: 177, hardfork: "cancun", chains: { 177: { hardforkHistory: { cancun: 0 } } },
    forking: { url: "https://mainnet.hsk.xyz", ...(process.env.FORK_BLOCK ? { blockNumber: Number(process.env.FORK_BLOCK) } : {}) } } },
  mocha: { timeout: 300000 },
};

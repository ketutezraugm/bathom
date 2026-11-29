// Deploys BathomVault. The deployer is the operator; the owner (browser wallet) is only an address.
const fs = require('fs');
const hre = require('hardhat');
const { POOL, NPM, SWAP_ROUTER, DEPLOYED, DEFAULT_MANDATE } = require('./addresses');

async function main() {
  const { ethers, network } = hre;
  const [deployer] = await ethers.getSigners();
  const owner = process.env.OWNER_ADDRESS;
  if (!ethers.isAddress(owner)) throw new Error('OWNER_ADDRESS must be set to an address');
  if (owner.toLowerCase() === deployer.address.toLowerCase())
    throw new Error('owner must differ from the deployer');
  const operator = process.env.OPERATOR_ADDRESS || deployer.address;
  if (operator.toLowerCase() !== deployer.address.toLowerCase())
    throw new Error('OPERATOR_ADDRESS must be the deployer');

  const factory = await ethers.getContractFactory('BathomVault');
  const vault = await factory.deploy(owner, NPM, SWAP_ROUTER, POOL, operator, DEFAULT_MANDATE);
  const receipt = await vault.deploymentTransaction().wait();
  const address = await vault.getAddress();
  console.log(
    `vault ${address}\nblock ${receipt.blockNumber}\nowner ${owner}\noperator ${operator}`,
  );

  // Only a mainnet deploy records itself; a fork run must never overwrite the real file.
  if (network.name === 'hashkey') {
    const record = { vault: address, block: receipt.blockNumber, chainId: 177 };
    fs.writeFileSync(DEPLOYED, JSON.stringify(record, null, 2) + '\n');
    console.log(`wrote ${DEPLOYED}`);
  } else {
    console.log(`network ${network.name}: deployed.json untouched; use VAULT_ADDRESS=${address}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

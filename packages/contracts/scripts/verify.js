// Verifies the deployed vault on Blockscout; constructor args match deploy.js.
const hre = require('hardhat');
const { POOL, NPM, SWAP_ROUTER, DEFAULT_MANDATE, vaultAddress } = require('./addresses');

async function main() {
  const owner = process.env.OWNER_ADDRESS;
  const operator = process.env.OPERATOR_ADDRESS;
  if (!owner || !operator)
    throw new Error('set OWNER_ADDRESS and OPERATOR_ADDRESS as they were at deploy');
  await hre.run('verify:verify', {
    address: vaultAddress(),
    constructorArguments: [owner, NPM, SWAP_ROUTER, POOL, operator, DEFAULT_MANDATE],
  });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

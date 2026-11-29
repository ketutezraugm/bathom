// Fork only: moves tokens from the pool into the vault by impersonation.
const { ethers, network } = require('hardhat');
const { POOL, vaultAddress } = require('./addresses');

async function main() {
  const url = network.config.url;
  if (url && !/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(url))
    throw new Error(`refusing to run against ${url}`);
  const vault = await ethers.getContractAt('BathomVault', vaultAddress());
  // default: 0.001 WBTC (8 dec) and $60 USDT (6 dec)
  const amounts = [
    BigInt(process.env.WBTC_RAW || 100_000),
    BigInt(process.env.USDT_RAW || 60_000000),
  ];
  await network.provider.send('hardhat_setBalance', [POOL, '0x56bc75e2d63100000']);
  await network.provider.send('hardhat_impersonateAccount', [POOL]);
  const pool = await ethers.getSigner(POOL);
  const tokens = [await vault.token0(), await vault.token1()];
  for (const [i, tok] of tokens.entries()) {
    const erc20 = await ethers.getContractAt(
      ['function transfer(address,uint256) returns (bool)'],
      tok,
      pool,
    );
    await (await erc20.transfer(await vault.getAddress(), amounts[i])).wait();
    console.log(`funded ${tok} ${amounts[i]}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

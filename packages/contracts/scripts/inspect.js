// Read-only snapshot of the vault.
const { ethers } = require('hardhat');
const { NPM, vaultAddress } = require('./addresses');

const POSITIONS =
  'function positions(uint256) view returns (uint96,address,address,address,uint24,int24,int24,uint128,uint256,uint256,uint128,uint128)';

async function main() {
  const v = await ethers.getContractAt('BathomVault', vaultAddress());
  const [owner, operator, m, paused, tokenId, value, hwm, ref] = await Promise.all([
    v.owner(),
    v.operator(),
    v.mandate(),
    v.paused(),
    v.tokenId(),
    v.value(),
    v.hwm(),
    v.referencePrice(),
  ]);
  console.log({
    vault: await v.getAddress(),
    owner,
    operator,
    paused,
    tokenId,
    valueUsd: Number(value) / 1e6,
    hwmUsd: Number(hwm) / 1e6,
    referenceTick: Number(ref.tick),
  });
  console.log('mandate', m.toObject());
  if (tokenId !== 0n) {
    const p = await (await ethers.getContractAt([POSITIONS], NPM)).positions(tokenId);
    console.log(`position ticks ${p[5]}..${p[6]} width ${p[6] - p[5]} liquidity ${p[7]}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

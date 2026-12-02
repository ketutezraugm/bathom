// Operator swap of idle USDT to WBTC inside the vault, so a USDT-only funding can mint a two-sided band.
// `USDT=45 npx hardhat run scripts/ratio-swap.js --network <net>`; DRY=1 only simulates; REASON overrides the logged reason.
// The vault caps each swap at maxSwapUsd ($50), spaces swaps by swapCooldownBlocks, and rejects a
// minOut under 99% of its TWAP reference, so minOut is exactly that floor.
const { ethers, network } = require('hardhat');
const { vaultAddress } = require('./addresses');

const DRY = process.env.DRY === '1';
const REASON = process.env.REASON ?? 'Ratio swap before the first mint: USDT to WBTC';

async function main() {
  if (!DRY && !['hashkey', 'localhost', 'hardhat'].includes(network.name))
    throw new Error(`refusing to send on ${network.name}`);
  const usd = Number(process.env.USDT);
  if (!(usd > 0 && usd <= 50)) throw new Error('set USDT to a dollar amount from 0 to 50');
  const amountIn = BigInt(Math.round(usd * 1e6));
  const v = await ethers.getContractAt('BathomVault', vaultAddress());
  const sqrtRef = (await v.referencePrice())[0];
  const refOut = (((amountIn << 96n) / sqrtRef) << 96n) / sqrtRef; // WBTC raw at the TWAP price
  const minOut = (refOut * 99n) / 100n;
  const reasonHash = ethers.keccak256(ethers.toUtf8Bytes(REASON));
  console.log({ amountIn, refOut, minOut, reason: REASON, reasonHash });

  if (DRY) {
    const out = await v.swap.staticCall(false, amountIn, minOut, reasonHash);
    console.log('dry run ok', out);
    return;
  }
  const tx = await v.swap(false, amountIn, minOut, reasonHash);
  console.log(`tx ${tx.hash}`);
  const rc = await tx.wait();
  for (const l of rc.logs) {
    const e = v.interface.parseLog(l);
    if (e?.name === 'Swapped') console.log('Swapped', e.args.toObject());
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

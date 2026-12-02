// First mint: a +-1% band around the reference tick from the vault's idle balances.
// `npx hardhat run scripts/first-mint.js --network <net>`; DRY=1 (or --dry under plain node) only simulates.
const { ethers, network } = require('hardhat');
const { vaultAddress } = require('./addresses');

const DRY = process.env.DRY === '1' || process.argv.includes('--dry');
const REASON = process.env.REASON ?? 'First mint: ±1% band around the 30-min TWAP';
const sqrtAt = (t) => 1.0001 ** (t / 2); // floats are fine: the min amounts carry a 1% margin

async function main() {
  if (!DRY && !['hashkey', 'localhost', 'hardhat'].includes(network.name))
    throw new Error(`refusing to send on ${network.name}`);
  const v = await ethers.getContractAt('BathomVault', vaultAddress());
  const erc20 = ['function balanceOf(address) view returns (uint256)'];
  const addr = await v.getAddress();
  const bal = async (t) => (await ethers.getContractAt(erc20, t)).balanceOf(addr);
  let [a0, a1] = [await bal(await v.token0()), await bal(await v.token1())];
  const spacing = Number(await v.tickSpacing());
  const ref = Number((await v.referencePrice()).tick);

  // Width nearest 200 ticks (ties go narrower); then the aligned lo whose centre is closest to the reference.
  const width = [180, 240].sort((a, b) => Math.abs(a - 200) - Math.abs(b - 200))[0];
  if (width % spacing) throw new Error(`width ${width} not aligned to spacing ${spacing}`);
  const base = Math.floor((ref - width / 2) / spacing) * spacing;
  const lo = [base, base + spacing].sort(
    (a, b) => Math.abs(a + width / 2 - ref) - Math.abs(b + width / 2 - ref),
  )[0];
  const hi = lo + width;

  const pool = await ethers.getContractAt(
    ['function slot0() view returns (uint160,int24)'],
    await v.pool(),
  );
  const sp = Number((await pool.slot0())[0]) / 2 ** 96;
  const cap = Number((await v.mandate()).maxNotionalUsd);
  const usd = Number(a0) * sp * sp + Number(a1);
  if (usd > cap) {
    const k = (cap * 0.999) / usd; // scale both sides down to stay under the notional cap
    a0 = BigInt(Math.floor(Number(a0) * k));
    a1 = BigInt(Math.floor(Number(a1) * k));
  }

  // Amounts the band takes at the current price, from the liquidity the scarcer side allows.
  const [sa, sb] = [sqrtAt(lo), sqrtAt(hi)];
  const sc = Math.min(Math.max(sp, sa), sb);
  const L = Math.min(
    sc < sb ? Number(a0) / (1 / sc - 1 / sb) : Infinity,
    sc > sa ? Number(a1) / (sc - sa) : Infinity,
  );
  const used0 = L * (1 / sc - 1 / sb);
  const used1 = L * (sc - sa);
  const min0 = BigInt(Math.floor(used0 * 0.99));
  const min1 = BigInt(Math.floor(used1 * 0.99));
  if (used0 < Number(a0) / 2 || used1 < Number(a1) / 2)
    console.warn(
      `WARNING: mint uses ${((used0 / Number(a0)) * 100).toFixed(0)}% of token0 and ` +
        `${((used1 / Number(a1)) * 100).toFixed(0)}% of token1; a ratio swap would help (not done here)`,
    );

  const reasonHash = ethers.keccak256(ethers.toUtf8Bytes(REASON));
  const args = [lo, hi, a0, a1, min0, min1, false, 0n, 0n, reasonHash];
  console.log({
    refTick: ref,
    lo,
    hi,
    width,
    a0,
    a1,
    min0,
    min1,
    swapIn: 0n,
    reasonHash,
    reason: REASON,
  });

  if (DRY) {
    await v.rebalance.staticCall(...args);
    console.log(
      `dry run ok: would mint ~${used0.toFixed(0)} token0 and ~${used1.toFixed(0)} token1`,
    );
    return;
  }
  const tx = await v.rebalance(...args);
  console.log(`tx ${tx.hash}`);
  const rc = await tx.wait();
  for (const l of rc.logs) {
    const e = v.interface.parseLog(l);
    if (e?.name === 'Rebalanced') console.log('Rebalanced', e.args.toObject());
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

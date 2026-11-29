const { ethers, network } = require("hardhat");

const A = {
  npm: "0xDF0A9b833Db0E4CeEa103A4408f3B68e7FC0cad5",
  pool: "0xd9EA2cE468957Ba49cCC38C4758Ed6ecD561449A", // WBTC/USDT 0.3%
};
const erc20 = ["function balanceOf(address) view returns (uint256)", "function transfer(address,uint256) returns (bool)"];
const poolAbi = ["function token0() view returns (address)", "function token1() view returns (address)"];
const npmAbi = [
  "function positions(uint256) view returns (uint96,address,address,address,uint24,int24,int24,uint128,uint256,uint256,uint128,uint128)",
];
const SPACING = 60;
const USD = (n) => BigInt(n) * 10n ** 6n;
const defaultMandate = {
  maxWidthTicks: 400, maxCenterDevBps: 50, twapWindow: 1800, maxNotionalUsd: USD(250), maxSwapUsd: USD(50),
  maxSwapDevBps: 150, swapCooldownBlocks: 30, stopLossBps: 9000,
};

// Pays the vault from the pool's own balances: the pool holds both tokens and needs no key on a fork.
async function fund(token, to, amount) {
  await network.provider.send("hardhat_setBalance", [A.pool, "0x" + (10n ** 20n).toString(16)]);
  await network.provider.request({ method: "hardhat_impersonateAccount", params: [A.pool] });
  const c = new ethers.Contract(token, erc20, await ethers.getSigner(A.pool));
  await (await c.transfer(to, amount)).wait();
}

async function setup(mandate = {}) {
  const [owner, op, other] = await ethers.getSigners();
  const pool = new ethers.Contract(A.pool, poolAbi, owner);
  const [t0, t1] = [await pool.token0(), await pool.token1()];
  const vault = await (await ethers.getContractFactory("BathomVault")).deploy(A.npm, A.pool, op.address, { ...defaultMandate, ...mandate });
  const va = await vault.getAddress();
  await fund(t0, va, 10n ** 6n); // 0.01 WBTC
  await fund(t1, va, USD(500));
  const npm = new ethers.Contract(A.npm, npmAbi, owner);
  return { owner, op, other, vault, npm, t0, t1 };
}

// Band centred on a tick, snapped so both ends sit on the pool's tick spacing.
const band = (mid, half) => [mid - half, mid + half];
const snap = (t, unit = SPACING) => Math.floor(t / unit) * unit;

module.exports = { A, USD, SPACING, setup, band, snap };

const { ethers, network } = require('hardhat');

const A = {
  npm: '0xDF0A9b833Db0E4CeEa103A4408f3B68e7FC0cad5',
  router: '0x2c16f75b95Cf1390c328aB70e2CEE7f4b80bD8F3', // SwapRouter02
  pool: '0xd9EA2cE468957Ba49cCC38C4758Ed6ecD561449A', // WBTC/USDT 0.3%
};
const erc20 = [
  'function balanceOf(address) view returns (uint256)',
  'function transfer(address,uint256) returns (bool)',
];
const poolAbi = [
  'function token0() view returns (address)',
  'function token1() view returns (address)',
];
const npmAbi = [
  'function positions(uint256) view returns (uint96,address,address,address,uint24,int24,int24,uint128,uint256,uint256,uint128,uint128)',
];
const SPACING = 60;
const USD = (n) => BigInt(n) * 10n ** 6n;
const defaultMandate = {
  maxWidthTicks: 400,
  maxCenterDevBps: 50,
  twapWindow: 1800,
  maxNotionalUsd: USD(250),
  maxSwapUsd: USD(50),
  maxSwapDevBps: 150,
  swapCooldownBlocks: 30,
  stopLossBps: 9000,
};

// Pays the vault from the pool's own balances: the pool holds both tokens and needs no key on a fork.
async function fund(token, to, amount) {
  await network.provider.send('hardhat_setBalance', [A.pool, '0x' + (10n ** 20n).toString(16)]);
  await network.provider.request({ method: 'hardhat_impersonateAccount', params: [A.pool] });
  const c = new ethers.Contract(token, erc20, await ethers.getSigner(A.pool));
  await (await c.transfer(to, amount)).wait();
}

async function setup(mandate = {}) {
  const [owner, op, other] = await ethers.getSigners();
  const pool = new ethers.Contract(A.pool, poolAbi, owner);
  const [t0, t1] = [await pool.token0(), await pool.token1()];
  const vault = await (
    await ethers.getContractFactory('BathomVault')
  ).deploy(owner.address, A.npm, A.router, A.pool, op.address, { ...defaultMandate, ...mandate });
  const va = await vault.getAddress();
  await fund(t0, va, 10n ** 6n); // 0.01 WBTC
  await fund(t1, va, USD(500));
  const npm = new ethers.Contract(A.npm, npmAbi, owner);
  return { owner, op, other, vault, npm, t0, t1 };
}

// Swaps from a pool-funded account so the pool price moves; returns nothing, callers read the vault.
async function pushPrice(tokenIn, tokenOut, amountIn, signer) {
  await fund(tokenIn, signer.address, amountIn);
  const t = new ethers.Contract(
    tokenIn,
    [...erc20, 'function approve(address,uint256) returns (bool)'],
    signer,
  );
  await (await t.approve(A.router, amountIn)).wait();
  const r = new ethers.Contract(
    A.router,
    [
      'function exactInputSingle((address,address,uint24,address,uint256,uint256,uint160)) payable returns (uint256)',
    ],
    signer,
  );
  await (
    await r.exactInputSingle([tokenIn, tokenOut, 3000, signer.address, amountIn, 0, 0])
  ).wait();
}

// Band of ±half ticks around mid; callers pass values on the tick spacing.
const band = (mid, half) => [mid - half, mid + half];

module.exports = { A, USD, SPACING, setup, fund, band, pushPrice };

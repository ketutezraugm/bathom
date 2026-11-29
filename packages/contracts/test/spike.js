const { ethers, network } = require("hardhat");
const { expect } = require("chai");
const A = {
  npm: "0xDF0A9b833Db0E4CeEa103A4408f3B68e7FC0cad5", router: "0x2c16f75b95Cf1390c328aB70e2CEE7f4b80bD8F3",
  whsk: "0xB210D2120d57b758EE163cFfb43e73728c471Cf1", usdt: "0xf1b50ed67a9e2cc94ad3c477779e2d4cbfff9029",
  pool: "0x4ff515761864e7838B0AdB8b5b2B8B7A068905dC", feed: "0x86CE42c1b714149Dc3A7b17169EF67b5F78A224b",
};
const erc20 = ["function balanceOf(address) view returns (uint256)", "function approve(address,uint256) returns (bool)", "function transfer(address,uint256) returns (bool)", "function deposit() payable"];
const poolAbi = ["function slot0() view returns (uint160,int24,uint16,uint16,uint16,uint8,bool)", "function liquidity() view returns (uint128)"];
const feedAbi = ["function latestRoundData() view returns (uint80,int256,uint256,uint256,uint80)"];
const npmAbi = ["function positions(uint256) view returns (uint96,address,address,address,uint24,int24,int24,uint128,uint256,uint256,uint128,uint128)"];
const routerAbi = ["function exactInputSingle((address,address,uint24,address,uint256,uint256,uint160)) payable returns (uint256)"];

const rb = (v, ...a) => v.connect(op).rebalance(...a);
let owner, op, other, whsk, usdt, pool, vault, feed, npm, tick0, spacing = 60, log = {};
const floor = (t) => Math.floor(t / spacing) * spacing;
const priceToTick = (p8) => Math.log(Number(p8) / 1e8 * 1e6 / 1e18) / Math.log(1.0001);

describe("vault fork", function () {
  before(async () => {
    [owner, op, other] = await ethers.getSigners();
    whsk = new ethers.Contract(A.whsk, erc20, owner); usdt = new ethers.Contract(A.usdt, erc20, owner);
    pool = new ethers.Contract(A.pool, poolAbi, owner); feed = new ethers.Contract(A.feed, feedAbi, owner);
    npm = new ethers.Contract(A.npm, npmAbi, owner);
    const blk = await ethers.provider.getBlock("latest");
    const [, ans, , upd] = await feed.latestRoundData();
    log.feed = { answer8: ans.toString(), ageSec: blk.timestamp - Number(upd) };
    await network.provider.send("hardhat_setBalance", [owner.address, "0x" + (10n ** 24n).toString(16)]);
    await whsk.deposit({ value: ethers.parseEther("20000") });
    await whsk.approve(A.router, ethers.MaxUint256);
    const s0 = await pool.slot0();
    // $200 sell of WHSK: 200 / price
    const sellAmt = ethers.parseEther(String(Math.round(200 / (Number(ans) / 1e8))));
    const router = new ethers.Contract(A.router, routerAbi, owner);
    const u0 = await usdt.balanceOf(owner.address);
    const rc = await (await router.exactInputSingle([A.whsk, A.usdt, 3000, owner.address, sellAmt, 0, 0])).wait();
    const u1 = await usdt.balanceOf(owner.address);
    const s1 = await pool.slot0();
    const px = (s) => (Number(s[0]) / 2 ** 96) ** 2 * 1e12;
    log.swap = { sellWHSK: ethers.formatEther(sellAmt), usdtOut: ethers.formatUnits(u1 - u0, 6), gas: rc.gasUsed.toString(),
      tickBefore: Number(s0[1]), tickAfter: Number(s1[1]), poolPxBefore: px(s0), poolPxAfter: px(s1), pxMovePct: (px(s1) / px(s0) - 1) * 100,
      oracleUsd: Number(ans) / 1e8, poolLiquidity: (await pool.liquidity()).toString() };
    tick0 = Number(s1[1]);
    log.oracleTick = priceToTick(ans);
    const V = await ethers.getContractFactory("BathomVault");
    vault = await V.deploy(A.npm, A.feed, op.address, { pool: A.pool, maxWidthBps: 400, maxCenterDeviationBps: 300, maxStaleness: 86400, maxNotionalUsd: 1000n * 10n ** 6n });
    // APRO feed is behind a Chainlink SimpleReadAccessController: contracts revert "No access" unless whitelisted. Impersonate its owner.
    const acOwner = "0x9876742000de2561586a59f33cd2a4155abac7a7";
    await network.provider.send("hardhat_setBalance", [acOwner, "0x" + (10n ** 20n).toString(16)]);
    await network.provider.request({ method: "hardhat_impersonateAccount", params: [acOwner] });
    const ac = new ethers.Contract("0xb22daaaada8a6d55b150874a1e730161cb9846bc", ["function addAccess(address)"], await ethers.getSigner(acOwner));
    await (await ac.addAccess(await vault.getAddress())).wait();
    await whsk.transfer(await vault.getAddress(), ethers.parseEther("1000"));
    await usdt.transfer(await vault.getAddress(), 100n * 10n ** 6n);
  });
  after(() => console.log(JSON.stringify(log, null, 1)));

  const oc = () => Math.round(priceToTick(log.feed.answer8)) ;
  it("a) mint in mandate", async () => {
    const c = floor(oc());
    const tx = await rb(vault, c - 120, c + 120, ethers.parseEther("500"), 40n * 10n ** 6n, 0, 0);
    const r = await tx.wait(); log.mintGas = r.gasUsed.toString();
    const id = await vault.tokenId(); const p = await npm.positions(id);
    log.mint = { tokenId: id.toString(), liquidity: p[7].toString(), ticks: [Number(p[5]), Number(p[6])] };
    expect(p[7]).to.be.gt(0n);
  });
  it("b) rebalance to new band", async () => {
    const c = floor(oc());
    const tx = await rb(vault, c - 180, c + 60, ethers.parseEther("500"), 40n * 10n ** 6n, 0, 0);
    const r = await tx.wait(); log.rebalanceGas = r.gasUsed.toString();
    const id = await vault.tokenId(); const p = await npm.positions(id);
    log.rebal = { tokenId: id.toString(), liquidity: p[7].toString() };
    expect(p[7]).to.be.gt(0n);
  });
  it("c) too wide reverts", async () => {
    const c = floor(oc());
    await expect(rb(vault, c - 300, c + 300, 1n, 1n, 0, 0)).to.be.revertedWithCustomError(vault, "BandTooWide");
  });
  it("d) off-center reverts", async () => {
    const c = floor(oc()) + 1200; // ~12% off
    await expect(rb(vault, c - 120, c + 120, 1n, 1n, 0, 0)).to.be.revertedWithCustomError(vault, "CenterOffOracle");
  });
  it("notional reverts", async () => {
    const c = floor(oc());
    await expect(rb(vault, c - 120, c + 120, ethers.parseEther("20000"), 1n, 0, 0)).to.be.revertedWithCustomError(vault, "NotionalTooHigh");
  });
  it("g) non-operator reverts", async () => {
    const c = floor(oc());
    await expect(vault.connect(other).rebalance(c - 120, c + 120, 1n, 1n, 0, 0)).to.be.revertedWithCustomError(vault, "NotOperator");
  });
  it("f) pause pulls liquidity", async () => {
    const id = await vault.tokenId(); const va = await vault.getAddress();
    await vault.pause();
    await expect(npm.positions(id)).to.be.reverted; // burned
    log.afterPause = { whsk: ethers.formatEther(await whsk.balanceOf(va)), usdt: ethers.formatUnits(await usdt.balanceOf(va), 6), tokenId: (await vault.tokenId()).toString() };
    expect(await vault.paused()).to.eq(true);
    const c = floor(oc());
    await expect(rb(vault, c - 120, c + 120, 1n, 1n, 0, 0)).to.be.revertedWithCustomError(vault, "Paused");
    await vault.unpause();
  });
  it("e) stale oracle reverts", async () => {
    await network.provider.send("evm_increaseTime", [90000]); await network.provider.send("evm_mine");
    const c = floor(oc());
    await expect(rb(vault, c - 120, c + 120, 1n, 1n, 0, 0)).to.be.revertedWithCustomError(vault, "StaleOracle");
  });
});

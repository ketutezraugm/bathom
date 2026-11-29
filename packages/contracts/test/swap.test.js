const { ethers } = require('hardhat');
const { expect } = require('chai');
const { USD, SPACING, setup, band, pushPrice } = require('./helpers');

const NO_REASON = ethers.ZeroHash;
const REASON = ethers.id('arb');
const BTC = 10n ** 5n; // 0.001 WBTC, about $59 at the pinned block

describe('swap', function () {
  // each test moves the pool or the clock, so start every one from the pinned fork state
  let snap;
  beforeEach(async () => (snap = await ethers.provider.send('evm_snapshot', [])));
  afterEach(() => ethers.provider.send('evm_revert', [snap]));

  // minOut = reference amount times `keep`; 0.995 clears the contract's 1% floor, 0.98 does not
  const sell$ = async (c, usd, keep = 0.995) => {
    const [, tick] = await c.vault.referencePrice();
    const px = 1.0001 ** Number(tick); // token1 per token0 raw units
    return [BigInt(Math.floor((Number(usd) / px) * keep)), usd];
  };

  it('a valid $50 swap emits Swapped and prints gas', async () => {
    const c = await setup();
    const [minOut] = await sell$(c, USD(50));
    const sqrt = (await c.vault.referencePrice())[0];
    const tx = await c.vault.connect(c.op).swap(false, USD(50), minOut, REASON);
    await expect(tx).to.emit(c.vault, 'Swapped');
    const ev = (await tx.wait()).logs
      .map((l) => c.vault.interface.parseLog(l))
      .find((l) => l?.name === 'Swapped');
    expect(ev.args.zeroForOne).to.eq(false);
    expect(ev.args.amountIn).to.eq(USD(50));
    expect(ev.args.amountOut).to.be.gte(minOut);
    expect(ev.args.priceAfter).to.be.gt(ev.args.priceBefore); // buying token0 pushes the price up
    expect(ev.args.reasonHash).to.eq(REASON);
    console.log(
      '      swap gas',
      (await tx.wait()).gasUsed.toString(),
      'ref sqrt',
      sqrt.toString(),
    );
  });

  it('$51 reverts SwapTooLarge', async () => {
    const c = await setup();
    await expect(c.vault.connect(c.op).swap(false, USD(51), 0, REASON))
      .to.be.revertedWithCustomError(c.vault, 'SwapTooLarge')
      .withArgs(USD(51), USD(50));
  });

  it('a second swap inside the cooldown reverts SwapCooldown', async () => {
    const c = await setup();
    const [minOut] = await sell$(c, USD(10), 0.991);
    await c.vault.connect(c.op).swap(false, USD(10), minOut, REASON);
    await expect(
      c.vault.connect(c.op).swap(false, USD(10), minOut, REASON),
    ).to.be.revertedWithCustomError(c.vault, 'SwapCooldown');
    await ethers.provider.send('hardhat_mine', ['0x1e']);
    await c.vault.connect(c.op).swap(false, USD(10), minOut, REASON);
  });

  it('minOut below the reference amount less 1% reverts SwapSlippage', async () => {
    const c = await setup();
    const [minOut] = await sell$(c, USD(50), 0.98);
    await expect(
      c.vault.connect(c.op).swap(false, USD(50), minOut, REASON),
    ).to.be.revertedWithCustomError(c.vault, 'SwapSlippage');
  });

  it('a swap ending past maxSwapDevBps from the reference reverts PriceTooFarFromReference', async () => {
    const c = await setup();
    await pushPrice(c.t0, c.t1, 5n * BTC * 10n, (await ethers.getSigners())[2]); // sell 0.05 WBTC: spot falls well below the TWAP
    const [minOut] = await sell$(c, USD(50)); // cheap WBTC beats the reference amount, so only the price check can fire
    await expect(
      c.vault.connect(c.op).swap(false, USD(50), minOut, REASON),
    ).to.be.revertedWithCustomError(c.vault, 'PriceTooFarFromReference');
  });

  it('a ratio leg in rebalance recentres after the price leaves the band', async () => {
    const c = await setup();
    const [, tick] = await c.vault.referencePrice();
    const mid = Math.round(Number(tick) / SPACING) * SPACING;
    const [lo, hi] = band(mid, 120);
    await pushPrice(c.t0, c.t1, (BTC * 6n) / 10n, (await ethers.getSigners())[2]); // spot ends below the band
    const [minOut] = await sell$(c, USD(30));
    const tx = await c.vault
      .connect(c.op)
      .rebalance(lo, hi, BTC, USD(60), 0, 0, false, USD(30), minOut, NO_REASON);
    await expect(tx).to.emit(c.vault, 'Swapped').and.to.emit(c.vault, 'Rebalanced');
    console.log('      rebalance+ratio gas', (await tx.wait()).gasUsed.toString());
    const ev = (await tx.wait()).logs
      .map((l) => c.vault.interface.parseLog(l))
      .find((l) => l?.name === 'Rebalanced');
    expect(ev.args.a0).to.be.gt(0n);
    expect(ev.args.a1).to.be.gt(0n);
  });

  it('ratio leg above maxNotional/2 reverts SwapTooLarge', async () => {
    const c = await setup();
    const [, tick] = await c.vault.referencePrice();
    const mid = Math.round(Number(tick) / SPACING) * SPACING;
    const [lo, hi] = band(mid, 120);
    await expect(
      c.vault.connect(c.op).rebalance(lo, hi, 0, USD(10), 0, 0, false, USD(126), 0, NO_REASON),
    )
      .to.be.revertedWithCustomError(c.vault, 'SwapTooLarge')
      .withArgs(USD(126), USD(125));
  });

  describe('ratio leg shares the swap cooldown', () => {
    const ratio = async (c, usd = 30) => {
      const [, tick] = await c.vault.referencePrice();
      const mid = Math.round(Number(tick) / SPACING) * SPACING;
      const [lo, hi] = band(mid, 120);
      const [minOut] = await sell$(c, USD(usd));
      return () =>
        c.vault
          .connect(c.op)
          .rebalance(lo, hi, BTC, USD(60), 0, 0, false, USD(usd), minOut, NO_REASON);
    };

    it('two ratio-leg rebalances inside the cooldown revert SwapCooldown', async () => {
      const c = await setup();
      const go = await ratio(c);
      await go();
      await expect(go()).to.be.revertedWithCustomError(c.vault, 'SwapCooldown');
    });

    it('swap() right after a ratio-leg rebalance reverts SwapCooldown', async () => {
      const c = await setup();
      await (
        await ratio(c)
      )();
      const [minOut] = await sell$(c, USD(10), 0.991);
      await expect(
        c.vault.connect(c.op).swap(false, USD(10), minOut, REASON),
      ).to.be.revertedWithCustomError(c.vault, 'SwapCooldown');
    });

    it('a ratio-leg rebalance right after swap() reverts SwapCooldown', async () => {
      const c = await setup();
      const [minOut] = await sell$(c, USD(10), 0.991);
      await c.vault.connect(c.op).swap(false, USD(10), minOut, REASON);
      await expect((await ratio(c))()).to.be.revertedWithCustomError(c.vault, 'SwapCooldown');
    });

    it('a swapIn = 0 rebalance right after a swap still succeeds', async () => {
      const c = await setup();
      const [minOut] = await sell$(c, USD(10), 0.991);
      await c.vault.connect(c.op).swap(false, USD(10), minOut, REASON);
      const [, tick] = await c.vault.referencePrice();
      const mid = Math.round(Number(tick) / SPACING) * SPACING;
      const [lo, hi] = band(mid, 120);
      await expect(
        c.vault.connect(c.op).rebalance(lo, hi, BTC, USD(60), 0, 0, false, 0, 0, NO_REASON),
      ).to.emit(c.vault, 'Rebalanced');
    });
  });

  it('non-operator reverts NotOperator', async () => {
    const c = await setup();
    await expect(
      c.vault.connect(c.other).swap(false, USD(1), 0, REASON),
    ).to.be.revertedWithCustomError(c.vault, 'NotOperator');
  });
});

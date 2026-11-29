const { ethers } = require('hardhat');
const { expect } = require('chai');
const { USD, SPACING, setup, band } = require('./helpers');

const BTC = 10n ** 5n; // 0.001 WBTC, about $59 at the pinned block
const NO_REASON = ethers.ZeroHash;

describe('mandate', function () {
  let c, mid, ref;
  const rb = (lo, hi, a0 = BTC, a1 = USD(100), signer = c.op) =>
    c.vault.connect(signer).rebalance(lo, hi, a0, a1, 0, 0, false, 0, 0, NO_REASON);

  before(async () => {
    c = await setup();
    ref = Number((await c.vault.referencePrice())[1]);
    mid = Math.round(ref / SPACING) * SPACING; // within 30 ticks of the reference
  });

  it('mints inside the mandate and emits Rebalanced', async () => {
    const [lo, hi] = band(mid, 120);
    const tx = await rb(lo, hi);
    await expect(tx).to.emit(c.vault, 'Rebalanced');
    console.log('      mint gas', (await tx.wait()).gasUsed.toString());
    const p = await c.npm.positions(await c.vault.tokenId());
    expect(p[7]).to.be.gt(0n);
    expect([Number(p[5]), Number(p[6])]).to.deep.eq([lo, hi]);
  });

  it('rebalances to a new band, burning the old position', async () => {
    const old = await c.vault.tokenId();
    const [lo, hi] = band(mid, 180);
    const tx = await rb(lo, hi);
    console.log('      rebalance gas', (await tx.wait()).gasUsed.toString());
    expect(await c.vault.tokenId()).to.not.eq(old);
    await expect(c.npm.positions(old)).to.be.reverted;
  });

  it('band of 401 ticks reverts BandTooWide(401,400)', async () => {
    await expect(rb(mid - 200, mid + 201))
      .to.be.revertedWithCustomError(c.vault, 'BandTooWide')
      .withArgs(401, 400);
  });

  it('band of 400 ticks passes the width check (spacing 60 then rejects the off-grid ends)', async () => {
    await expect(rb(mid - 200, mid + 200)).to.be.revertedWithCustomError(c.vault, 'BadTicks');
  });

  it('centre up to 50 bps off the reference passes, further reverts CenterOffReference', async () => {
    const m = 30 * Math.floor((ref + 50) / 30); // 21..50 ticks (about bps) above the reference
    const h = 60 + (m % SPACING); // keeps both ends on the tick spacing
    await rb(m - h, m + h);
    const far = m + 30; // 51..80 ticks off
    const h2 = 60 + (far % SPACING);
    await expect(rb(far - h2, far + h2)).to.be.revertedWithCustomError(
      c.vault,
      'CenterOffReference',
    );
  });

  it('notional of $251 reverts NotionalTooHigh', async () => {
    const [lo, hi] = band(mid, 120);
    await expect(rb(lo, hi, 0n, USD(251)))
      .to.be.revertedWithCustomError(c.vault, 'NotionalTooHigh')
      .withArgs(USD(251), USD(250));
  });

  it('non-operator reverts NotOperator', async () => {
    const [lo, hi] = band(mid, 120);
    await expect(rb(lo, hi, 1n, 1n, c.other)).to.be.revertedWithCustomError(c.vault, 'NotOperator');
  });

  it('pause pulls liquidity and blocks rebalance', async () => {
    const id = await c.vault.tokenId();
    await c.vault.pause();
    await expect(c.npm.positions(id)).to.be.reverted;
    expect(await c.vault.tokenId()).to.eq(0n);
    const [lo, hi] = band(mid, 120);
    await expect(rb(lo, hi)).to.be.revertedWithCustomError(c.vault, 'Paused');
  });

  it("window beyond the pool's observations reverts TwapUnavailable", async () => {
    const w = await setup({ twapWindow: 4_000_000_000 });
    await expect(w.vault.referencePrice()).to.be.revertedWithCustomError(
      w.vault,
      'TwapUnavailable',
    );
    const [lo, hi] = band(mid, 120);
    await expect(
      w.vault.connect(w.op).rebalance(lo, hi, 1n, 1n, 0, 0, false, 0, 0, NO_REASON),
    ).to.be.revertedWithCustomError(w.vault, 'TwapUnavailable');
  });

  it('value is unchanged by minting a position', async () => {
    const w = await setup();
    const idle = await w.vault.value();
    const [lo, hi] = band(mid, 120);
    await w.vault.connect(w.op).rebalance(lo, hi, BTC, USD(100), 0, 0, false, 0, 0, NO_REASON);
    expect(await w.vault.value()).to.be.closeTo(idle, idle / 100n); // mint rounding and TWAP vs spot, under 1%
  });
});

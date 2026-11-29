const { ethers, network } = require('hardhat');
const { expect } = require('chai');
const { USD, SPACING, A, setup, band } = require('./helpers');

const NO_REASON = ethers.ZeroHash;
const BTC = 10n ** 5n;

describe('safety', function () {
  let snap;
  beforeEach(async () => (snap = await ethers.provider.send('evm_snapshot', [])));
  afterEach(() => ethers.provider.send('evm_revert', [snap]));

  // vault with a live position and hwm set; leftover idle tokens let us fake a loss
  const live = async () => {
    const c = await setup();
    const ref = Number((await c.vault.referencePrice())[1]);
    const [lo, hi] = band(Math.round(ref / SPACING) * SPACING, 120);
    await c.vault.connect(c.op).rebalance(lo, hi, BTC, USD(100), 0, 0, false, 0, 0, NO_REASON);
    return c;
  };

  // takes `bps` of the vault's current value out as idle USDT, as a loss would
  const lose = async (c, bps) => {
    const va = await c.vault.getAddress();
    const amt = ((await c.vault.value()) * BigInt(bps)) / 10000n;
    await network.provider.send('hardhat_setBalance', [va, '0x' + (10n ** 20n).toString(16)]);
    await network.provider.request({ method: 'hardhat_impersonateAccount', params: [va] });
    const t = new ethers.Contract(
      c.t1,
      ['function transfer(address,uint256) returns (bool)'],
      await ethers.getSigner(va),
    );
    await (await t.transfer(c.other.address, amt)).wait();
  };

  it('owner is the constructor argument, not the deployer', async () => {
    const [, op, other] = await ethers.getSigners();
    const v = await (
      await ethers.getContractFactory('BathomVault', op)
    ).deploy(other.address, A.npm, A.router, A.pool, op.address, {
      maxWidthTicks: 400,
      maxCenterDevBps: 50,
      twapWindow: 1800,
      maxNotionalUsd: USD(250),
      maxSwapUsd: USD(50),
      maxSwapDevBps: 150,
      swapCooldownBlocks: 30,
      stopLossBps: 9000,
    });
    expect(await v.owner()).to.eq(other.address);
  });

  it('hwm is set by the first rebalance', async () => {
    const c = await live();
    expect(await c.vault.hwm()).to.be.gt(0n);
  });

  it('trip at 91% of hwm reverts NotTripped', async () => {
    const c = await live();
    await lose(c, 900);
    await expect(c.vault.connect(c.other).trip()).to.be.revertedWithCustomError(
      c.vault,
      'NotTripped',
    );
  });

  it('trip at 89% by a random address pulls liquidity and pauses', async () => {
    const c = await live();
    await lose(c, 1100);
    const tx = await c.vault.connect(c.other).trip();
    await expect(tx).to.emit(c.vault, 'Tripped');
    console.log('      trip gas', (await tx.wait()).gasUsed.toString());
    expect(await c.vault.tokenId()).to.eq(0n);
    expect(await c.vault.paused()).to.eq(true);
  });

  it('trip before any hwm reverts NotTripped', async () => {
    const c = await setup();
    await expect(c.vault.trip()).to.be.revertedWithCustomError(c.vault, 'NotTripped');
  });

  it('withdraw 50% then trip reverts NotTripped', async () => {
    const c = await live();
    const t1 = new ethers.Contract(
      c.t1,
      ['function balanceOf(address) view returns (uint256)'],
      c.owner,
    );
    const va = await c.vault.getAddress();
    const tx = await c.vault.withdraw(c.t1, (await t1.balanceOf(va)) / 2n);
    await expect(tx).to.emit(c.vault, 'Withdrawn');
    await expect(c.vault.trip()).to.be.revertedWithCustomError(c.vault, 'NotTripped');
    await lose(c, 500); // hwm now tracks the smaller vault, so a real 5% loss still does not trip
    await expect(c.vault.trip()).to.be.revertedWithCustomError(c.vault, 'NotTripped');
  });

  it('pause is owner only and leaves no position', async () => {
    const c = await live();
    await expect(c.vault.connect(c.other).pause()).to.be.revertedWithCustomError(
      c.vault,
      'NotOwner',
    );
    const tx = await c.vault.pause();
    await expect(tx).to.emit(c.vault, 'VaultPaused').withArgs(c.owner.address);
    console.log('      pause gas', (await tx.wait()).gasUsed.toString());
    expect(await c.vault.tokenId()).to.eq(0n);
    await expect(
      c.vault.connect(c.op).rebalance(-60, 60, 0, 0, 0, 0, false, 0, 0, NO_REASON),
    ).to.be.revertedWithCustomError(c.vault, 'Paused');
  });

  it('the operator cannot call owner functions', async () => {
    const c = await setup();
    const v = c.vault.connect(c.op);
    const m = (await c.vault.mandate()).toObject();
    const calls = [
      () => v.withdraw(c.t1, 1),
      () => v.pause(),
      () => v.unpause(),
      () => v.setMandate(m),
      () => v.setOperator(c.other.address),
    ];
    for (const call of calls)
      await expect(call()).to.be.revertedWithCustomError(c.vault, 'NotOwner');
  });

  it('setMandate above the hard ceilings reverts BadMandate', async () => {
    const c = await setup();
    const m = { ...(await c.vault.mandate()).toObject() };
    await expect(c.vault.setMandate({ ...m, maxWidthTicks: 1001 })).to.be.revertedWithCustomError(
      c.vault,
      'BadMandate',
    );
    await expect(
      c.vault.setMandate({ ...m, maxNotionalUsd: USD(1001) }),
    ).to.be.revertedWithCustomError(c.vault, 'BadMandate');
    await expect(c.vault.setMandate({ ...m, stopLossBps: 10001 })).to.be.revertedWithCustomError(
      c.vault,
      'BadMandate',
    );
    await expect(c.vault.setMandate({ ...m, twapWindow: 0 })).to.be.revertedWithCustomError(
      c.vault,
      'BadMandate',
    );
    await expect(c.vault.setMandate({ ...m, maxWidthTicks: 1000 })).to.emit(c.vault, 'MandateSet');
    expect((await c.vault.mandate()).maxWidthTicks).to.eq(1000n);
  });

  it('setOperator rotates the key and emits OperatorSet', async () => {
    const c = await setup();
    await expect(c.vault.setOperator(c.other.address))
      .to.emit(c.vault, 'OperatorSet')
      .withArgs(c.op.address, c.other.address);
    expect(await c.vault.operator()).to.eq(c.other.address);
  });

  it('unpause resets hwm to the current value', async () => {
    const c = await live();
    await lose(c, 1100);
    await c.vault.trip();
    await c.vault.unpause();
    expect(await c.vault.paused()).to.eq(false);
    expect(await c.vault.hwm()).to.eq(await c.vault.value());
    await expect(c.vault.trip()).to.be.revertedWithCustomError(c.vault, 'NotTripped');
  });

  it('poke raises hwm only', async () => {
    const c = await live();
    const h = await c.vault.hwm();
    await lose(c, 500);
    await c.vault.poke();
    expect(await c.vault.hwm()).to.eq(h); // value fell, hwm stays
    await network.provider.send('hardhat_setBalance', [
      c.other.address,
      '0x' + (10n ** 20n).toString(16),
    ]);
    const pool = await ethers.getImpersonatedSigner(A.pool);
    await network.provider.send('hardhat_setBalance', [A.pool, '0x' + (10n ** 20n).toString(16)]);
    await new ethers.Contract(
      c.t1,
      ['function transfer(address,uint256) returns (bool)'],
      pool,
    ).transfer(await c.vault.getAddress(), USD(2000));
    await c.vault.poke();
    expect(await c.vault.hwm()).to.eq(await c.vault.value());
    expect(await c.vault.hwm()).to.be.gt(h);
  });
});

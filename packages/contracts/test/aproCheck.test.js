const { ethers, network } = require('hardhat');
const { time } = require('@nomicfoundation/hardhat-network-helpers');
const { expect } = require('chai');
const { A, USD, SPACING, fund, band } = require('./helpers');

const APRO = '0x204ED500ab56A2E19B051561258E3A45c850360F'; // BTC/USD proxy, rejects contract callers
const ACCESS = '0xb0120807783212cc7d6c4b32a2a27fef2a19b143'; // its access controller (addAccess, owner-only)
const BTC = 10n ** 5n;

describe('apro check (BathomVaultV2)', function () {
  let owner, op, vault, mid;
  const mandate = {
    maxWidthTicks: 400,
    maxCenterDevBps: 50,
    twapWindow: 1800,
    maxNotionalUsd: USD(250),
    maxSwapUsd: USD(50),
    maxSwapDevBps: 150,
    swapCooldownBlocks: 30,
    stopLossBps: 9000,
    maxTwapAproDevBps: 0,
    aproMaxAgeS: 86400,
  };
  const rb = () => {
    const [lo, hi] = band(mid, 120);
    return vault.connect(op).rebalance(lo, hi, BTC, USD(100), 0, 0, false, 0, 0, ethers.ZeroHash);
  };
  const setMandate = (m) => vault.setMandate({ ...mandate, ...m });

  before(async () => {
    [owner, op] = await ethers.getSigners();
    vault = await (
      await ethers.getContractFactory('BathomVaultV2')
    ).deploy(owner.address, A.npm, A.router, A.pool, op.address, APRO, mandate);
    const va = await vault.getAddress();
    const [t0, t1] = [await vault.token0(), await vault.token1()];
    await fund(t0, va, 10n ** 6n);
    await fund(t1, va, USD(500));
    mid = Math.round(Number((await vault.referencePrice())[1]) / SPACING) * SPACING;
  });

  it('disabled (0) rebalances like v1', async () => {
    await expect(rb()).to.emit(vault, 'Rebalanced');
  });

  it('enabled but not whitelisted: rebalance and swap revert AproUnavailable', async () => {
    await setMandate({ maxTwapAproDevBps: 500 });
    await expect(rb()).to.be.revertedWithCustomError(vault, 'AproUnavailable');
    await expect(
      vault.connect(op).swap(false, USD(10), 0, ethers.ZeroHash),
    ).to.be.revertedWithCustomError(vault, 'AproUnavailable');
  });

  describe('whitelisted by the access controller owner', () => {
    before(async () => {
      const ctl = new ethers.Contract(
        ACCESS,
        ['function owner() view returns (address)', 'function addAccess(address)'],
        ethers.provider,
      );
      const adm = await ctl.owner();
      await network.provider.send('hardhat_setBalance', [adm, '0x' + (10n ** 20n).toString(16)]);
      await network.provider.request({ method: 'hardhat_impersonateAccount', params: [adm] });
      await (
        await ctl.connect(await ethers.getSigner(adm)).addAccess(await vault.getAddress())
      ).wait();
    });

    it('within the deviation the rebalance passes', async () => {
      await expect(rb()).to.emit(vault, 'Rebalanced');
    });

    it('past the limit it reverts TwapAproDeviation', async () => {
      await setMandate({ maxTwapAproDevBps: 1 });
      await expect(rb()).to.be.revertedWithCustomError(vault, 'TwapAproDeviation');
    });

    it('a stale answer reverts AproStale', async () => {
      await setMandate({ maxTwapAproDevBps: 10000, aproMaxAgeS: 3600 });
      await time.increase(7200);
      await expect(rb()).to.be.revertedWithCustomError(vault, 'AproStale');
    });
  });
});

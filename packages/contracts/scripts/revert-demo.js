// Deliberate reverted tx: a 401-tick band against the 400-tick mandate, so the vault rejects it on chain.
// `npx hardhat run scripts/revert-demo.js --network <net>`; on hashkey also set CONFIRM_REVERT_DEMO=yes (spends real gas).
const { ethers, network } = require('hardhat');
const { vaultAddress } = require('./addresses');

const REASON = 'Range wider than 4%. Mandate limit is 4%. The vault rejected it';

async function main() {
  if (!['hashkey', 'localhost', 'hardhat'].includes(network.name))
    throw new Error(`refusing to send on ${network.name}`);
  if (network.name === 'hashkey' && process.env.CONFIRM_REVERT_DEMO !== 'yes')
    throw new Error('set CONFIRM_REVERT_DEMO=yes to send the revert on hashkey');
  const v = await ethers.getContractAt('BathomVault', vaultAddress());
  const reasonHash = ethers.keccak256(ethers.toUtf8Bytes(REASON));
  const ref = Number((await v.referencePrice()).tick);
  const lo = Math.floor(ref / 60) * 60 - 200;
  const args = [lo, lo + 401, 0n, 0n, 0n, 0n, false, 0n, 0n, reasonHash];

  // Explicit gasLimit skips estimation, which would fail before anything is sent.
  // A node that throws on failed txs (hardhat) rejects the send but still mines it; the hash rides on the error.
  let hash;
  try {
    hash = (await v.rebalance(...args, { gasLimit: 300_000 })).hash;
  } catch (e) {
    hash = e.data?.txHash;
    if (!hash) throw e;
  }
  console.log(`tx ${hash}`);
  let rc;
  try {
    rc = await (await ethers.provider.getTransaction(hash)).wait();
  } catch (e) {
    rc = e.receipt; // ethers throws CALL_EXCEPTION for status 0 but attaches the receipt
    if (!rc) throw e;
  }
  console.log(`block ${rc.blockNumber} status ${rc.status}`);
  if (rc.status !== 0) throw new Error('expected the tx to revert');

  // Replay at the same block to read the revert data the receipt does not carry.
  try {
    await v.rebalance.staticCall(...args, { blockTag: rc.blockNumber });
    throw new Error('replay did not revert');
  } catch (e) {
    const err = e.revert ?? v.interface.parseError(e.data?.data ?? e.data);
    if (!err) throw e;
    console.log(`revert ${err.name}(${err.args.join(', ')})`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

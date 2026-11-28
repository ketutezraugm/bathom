import { createPublicClient, http } from "viem";
const c = createPublicClient({ transport: http("https://mainnet.hsk.xyz", { retryCount: 0 }) });
const head = await c.getBlockNumber();
const POOL = "0x4ff515761864e7838B0AdB8b5b2B8B7A068905dC";
let lo = 5000n, hi = 10000n;
while (lo + 1n < hi) { const m = (lo + hi) / 2n; try { await c.getLogs({ address: POOL, fromBlock: head - m, toBlock: head }); lo = m; } catch { hi = m; } }
console.log("max inclusive span (to-from) ok:", lo);

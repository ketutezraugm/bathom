import { createPublicClient, http, parseAbi, parseAbiItem, formatUnits, type Address } from "viem";
import { depthInBand, simulateSwap, addPosition, sqrtX96ToPrice, type PoolState, type TickInfo } from "./v3math.ts";
import { writeFileSync } from "fs";
const RPC = "https://mainnet.hsk.xyz", FACTORY = "0x972cA9D1662F5e029cD18327D29026532E84c742" as Address;
const QUOTER = "0x603f70466fDdbE3F238220B9a74FFF419a2BbFDD" as Address, MC3 = "0xcA11bde05977b3631167028862bE2a173976CA11" as Address;
const c = createPublicClient({ transport: http(RPC, { timeout: 60000 }), batch: { multicall: false } });
const POOLC = parseAbiItem("event PoolCreated(address indexed token0,address indexed token1,uint24 indexed fee,int24 tickSpacing,address pool)");
const SWAP = parseAbiItem("event Swap(address indexed sender,address indexed recipient,int256 amount0,int256 amount1,uint160 sqrtPriceX96,uint128 liquidity,int24 tick)");
const poolAbi = parseAbi(["function slot0() view returns (uint160 sqrtPriceX96,int24 tick,uint16 a,uint16 b,uint16 c,uint8 d,bool e)", "function liquidity() view returns (uint128)", "function tickBitmap(int16) view returns (uint256)", "function ticks(int24) view returns (uint128 liquidityGross,int128 liquidityNet,uint256,uint256,int56,uint160,uint32,bool)"]);
const erc = parseAbi(["function balanceOf(address) view returns (uint256)", "function decimals() view returns (uint8)", "function symbol() view returns (string)"]);
const quoterAbi = parseAbi(["function quoteExactInputSingle((address tokenIn,address tokenOut,uint256 amountIn,uint24 fee,uint160 sqrtPriceLimitX96)) returns (uint256 amountOut,uint160 sqrtPriceX96After,uint32 ticksCrossed,uint256 gasEstimate)"]);
const head = await c.getBlockNumber();
async function par<T, R>(xs: T[], n: number, f: (x: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(xs.length); let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < xs.length) { const k = i++; for (let a = 0; ; a++) { try { out[k] = await f(xs[k]); break; } catch (e) { if (a > 3) throw e; await new Promise(r => setTimeout(r, 500 * (a + 1))); } } } }));
  return out;
}
const chunks = (from: bigint, to: bigint) => { const r: [bigint, bigint][] = []; for (let s = from; s <= to; s += 5000n) r.push([s, s + 4999n > to ? to : s + 4999n]); return r; };
// 1. pools
const bs: any = await (await fetch("https://hsk.blockscout.com/api/v2/addresses/" + FACTORY + "/logs")).json();
if (bs.next_page_params) throw new Error("paginated");
const pools = bs.items.filter((l: any) => l.decoded?.method_call?.startsWith("PoolCreated")).map((l: any) => { const v = Object.fromEntries(l.decoded.parameters.map((p: any) => [p.name, p.value])); return { pool: v.pool as Address, t0: v.token0 as Address, t1: v.token1 as Address, fee: Number(v.fee), spacing: Number(v.tickSpacing), created: BigInt(l.block_number) }; });
console.log("pools", pools.length);
const toks = [...new Set(pools.flatMap((p: any) => [p.t0, p.t1]))] as Address[];
const meta: Record<string, { sym: string; dec: number }> = {};
await par(toks, 8, async a => {
  const [sym, dec] = await Promise.all([c.readContract({ address: a, abi: erc, functionName: "symbol" }).catch(() => "?"), c.readContract({ address: a, abi: erc, functionName: "decimals" }).catch(() => 18)]);
  meta[a.toLowerCase()] = { sym: String(sym).slice(0, 14), dec: Number(dec) };
});
const info = await par(pools, 6, async (p: any) => {
  const [s0, liq, b0, b1] = await Promise.all([c.readContract({ address: p.pool, abi: poolAbi, functionName: "slot0", blockNumber: head }), c.readContract({ address: p.pool, abi: poolAbi, functionName: "liquidity", blockNumber: head }),
    c.readContract({ address: p.t0, abi: erc, functionName: "balanceOf", args: [p.pool], blockNumber: head }), c.readContract({ address: p.t1, abi: erc, functionName: "balanceOf", args: [p.pool], blockNumber: head })]);
  return { s0, liq, b0, b1 };
});
const from7 = head - 302400n;
const addrs = pools.map((p: any) => p.pool);
const sw = (await par(chunks(from7, head), 6, ([f, t]) => c.getLogs({ address: addrs, event: SWAP, fromBlock: f, toBlock: t }))).flat();
const cnt: Record<string, { n: number; last: bigint; n24: number }> = {};
for (const l of sw) { const k = l.address.toLowerCase(); const o = cnt[k] ??= { n: 0, last: 0n, n24: 0 }; o.n++; if (l.blockNumber! > o.last) o.last = l.blockNumber!; if (l.blockNumber! > head - 43200n) o.n24++; }
const px: Record<string, number> = {};
const symOf = (a: string) => meta[a.toLowerCase()].sym;
for (const a of toks) if (/^(USDT|USDC|USDT0|USD.?0)$/i.test(symOf(a))) px[a.toLowerCase()] = 1;
const f = (x: bigint, d: number) => Number(formatUnits(x, d));
const mid = pools.map((p, i) => sqrtX96ToPrice(info[i].s0[0], meta[p.t0.toLowerCase()].dec, meta[p.t1.toLowerCase()].dec)); // token1 per token0
for (let it = 0; it < 4; it++) {
  const bestV: Record<string, number> = {}, bestP: Record<string, number> = {};
  pools.forEach((p, i) => {
    const k0 = p.t0.toLowerCase(), k1 = p.t1.toLowerCase();
    const v0 = f(info[i].b0, meta[k0].dec), v1 = f(info[i].b1, meta[k1].dec);
    for (const [known, unk, ratio, kv] of [[k0, k1, 1 / mid[i], v0], [k1, k0, mid[i], v1]] as const) {
      const usd = kv * (px[known] ?? 0);
      if (px[known] != null && px[unk] == null && usd > 100 && usd > (bestV[unk] ?? 0)) { bestV[unk] = usd; bestP[unk] = px[known] * ratio; }
    }
  });
  for (const k of Object.keys(bestP)) px[k] = bestP[k];
}
console.log("prices", Object.fromEntries(toks.map(a => [symOf(a), px[a.toLowerCase()]])));
async function fetchTicks(pool: Address, spacing: number): Promise<TickInfo[]> {
  const minW = Math.floor(Math.floor(-887272 / spacing) / 256), maxW = Math.floor(Math.floor(887272 / spacing) / 256);
  const words: number[] = []; for (let w = minW; w <= maxW; w++) words.push(w);
  const bm: bigint[] = [];
  for (let i = 0; i < words.length; i += 500) bm.push(...await c.multicall({ multicallAddress: MC3, blockNumber: head, allowFailure: false, batchSize: 100000, contracts: words.slice(i, i + 500).map(w => ({ address: pool, abi: poolAbi, functionName: "tickBitmap", args: [w] }) as const) }));
  const idx: number[] = []; words.forEach((w, i) => { for (let b = 0; b < 256; b++) if ((bm[i] >> BigInt(b)) & 1n) idx.push((w * 256 + b) * spacing); });
  const ti = idx.length ? await c.multicall({ multicallAddress: MC3, blockNumber: head, allowFailure: false, batchSize: 100000, contracts: idx.map(t => ({ address: pool, abi: poolAbi, functionName: "ticks", args: [t] }) as const) }) : [];
  return idx.map((tick, i) => ({ tick, liquidityNet: ti[i][1] })).sort((a, b) => a.tick - b.tick);
}
const blockTs = async (b: bigint) => Number((await c.getBlock({ blockNumber: b })).timestamp);
async function lastSwapBs(a: string) { try { const j: any = await (await fetch("https://hsk.blockscout.com/api/v2/addresses/" + a + "/logs")).json(); const x = j.items.find((i: any) => i.decoded?.method_call?.startsWith("Swap")); return x ? "<7d:" + x.block_timestamp.slice(0, 16) : "none seen"; } catch { return "?"; } }
const rows: any[] = [];
for (let i = 0; i < pools.length; i++) {
  const p = pools[i], k0 = p.t0.toLowerCase(), k1 = p.t1.toLowerCase(), d0 = meta[k0].dec, d1 = meta[k1].dec;
  const p0 = px[k0], p1 = px[k1];
  const cn = cnt[p.pool.toLowerCase()];
  const row: any = { pool: p.pool, pair: `${symOf(k0)}/${symOf(k1)}`, fee: p.fee / 1e4, t0: p.t0, t1: p.t1, liq: info[i].liq.toString(), sw7: cn?.n ?? 0, sw24: cn?.n24 ?? 0 };
  row.last = cn ? new Date(await blockTs(cn.last) * 1000).toISOString().slice(0, 16) : await lastSwapBs(p.pool);
  row.bal0 = f(info[i].b0, d0); row.bal1 = f(info[i].b1, d1);
  if (p0 == null && p1 == null) { row.tvl = null; rows.push(row); continue; }
  const q0 = p0 ?? p1! / mid[i], q1 = p1 ?? p0! * mid[i];
  row.tvl = row.bal0 * q0 + row.bal1 * q1;
  try {
    const s: PoolState = { sqrtPriceX96: info[i].s0[0], tick: info[i].s0[1], liquidity: info[i].liq, fee: p.fee, tickSpacing: p.spacing, dec0: d0, dec1: d1 };
    const ticks = await fetchTicks(p.pool, p.spacing);
    row.nticks = ticks.length;
    const d = depthInBand(s, ticks, mid[i], 200); row.depth = f(d.amount0, d0) * q0 + f(d.amount1, d1) * q1;
    const sell0 = !(q0 === 1 && q1 !== 1);
    const pin = sell0 ? q0 : q1, dIn = sell0 ? d0 : d1, dOut = sell0 ? d1 : d0, tIn = sell0 ? p.t0 : p.t1, tOut = sell0 ? p.t1 : p.t0;
    const midIn = sell0 ? mid[i] : 1 / mid[i];
    row.sell = symOf(tIn);
    const amt = (usd: number) => BigInt(Math.round((usd / pin) * 1e6)) * 10n ** BigInt(dIn) / 10n ** 6n;
    const imp = (usd: number, out: bigint) => (1 - f(out, dOut) / ((usd / pin) * (1 - p.fee / 1e6) * midIn)) * 100;
    for (const usd of [200, 1000]) {
      let out: bigint | null = null;
      try { out = (await c.simulateContract({ address: QUOTER, abi: quoterAbi, functionName: "quoteExactInputSingle", args: [{ tokenIn: tIn, tokenOut: tOut, amountIn: amt(usd), fee: p.fee, sqrtPriceLimitX96: 0n }], blockNumber: head })).result[0]; } catch {}
      const mine = simulateSwap(s, ticks, amt(usd), sell0);
      row["imp" + usd] = out != null ? imp(usd, out) : null; row["impOwn" + usd] = mine.unfilled > 0n ? 100 : imp(usd, mine.amountOut);
    }
    row.cf = {};
    for (const add of [0, 25, 50, 500]) {
      const cf = add ? addPosition(s, ticks, mid[i], 200, add) : { state: s, ticks };
      const r = simulateSwap(cf.state, cf.ticks, amt(200), sell0);
      row.cf[add] = r.unfilled > 0n ? 100 : imp(200, r.amountOut);
    }
  } catch (e: any) { row.err = String(e.shortMessage ?? e.message).slice(0, 100); }
  rows.push(row);
}
rows.sort((a, b) => (b.tvl ?? -1) - (a.tvl ?? -1));
writeFileSync("out.json", JSON.stringify({ head: head.toString(), prices: px, meta, rows }, (_, v) => typeof v === "bigint" ? v.toString() : v, 1));
for (const r of rows) console.log([r.pool.slice(0, 8), r.pair, r.fee, r.tvl?.toFixed(0), r.depth?.toFixed(0), r.imp200?.toFixed?.(3), r.impOwn200?.toFixed?.(3), r.imp1000?.toFixed?.(3), r.sw7, r.last, r.err ?? ""].join(" | "));

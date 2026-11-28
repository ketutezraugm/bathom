// Read-only feasibility spike. Run: npx tsx spike.ts
import { createPublicClient, http, parseAbi, parseAbiItem, formatUnits, keccak256, toHex, type Address } from "viem";
import { depthInBand, simulateSwap, addPosition, sqrtX96ToPrice, type PoolState, type TickInfo } from "./v3math.ts";

const RPC = "https://mainnet.hsk.xyz";
const POOL = "0x4ff515761864e7838B0AdB8b5b2B8B7A068905dC" as Address;
const WHSK = "0xB210D2120d57b758EE163cFfb43e73728c471Cf1" as Address;
const USDT = "0xf1b50ed67a9e2cc94ad3c477779e2d4cbfff9029" as Address;
const QUOTER = "0x603f70466fDdbE3F238220B9a74FFF419a2BbFDD" as Address;
const NPM = "0xDF0A9b833Db0E4CeEa103A4408f3B68e7FC0cad5" as Address;
const APRO = "0x86CE42c1b714149Dc3A7b17169EF67b5F78A224b" as Address;
const MC3 = "0xcA11bde05977b3631167028862bE2a173976CA11" as Address;

const c = createPublicClient({ transport: http(RPC, { timeout: 60000 }), batch: { multicall: false } });
const poolAbi = parseAbi([
  "function slot0() view returns (uint160 sqrtPriceX96,int24 tick,uint16 a,uint16 b,uint16 c,uint8 d,bool e)",
  "function liquidity() view returns (uint128)", "function tickSpacing() view returns (int24)", "function fee() view returns (uint24)",
  "function tickBitmap(int16) view returns (uint256)", "function ticks(int24) view returns (uint128 liquidityGross,int128 liquidityNet,uint256,uint256,int56,uint160,uint32,bool)",
]);
const erc20 = parseAbi(["function balanceOf(address) view returns (uint256)", "function decimals() view returns (uint8)"]);
const aproAbi = parseAbi(["function latestRoundData() view returns (uint80,int256,uint256,uint256,uint80)", "function decimals() view returns (uint8)"]);
const quoterAbi = parseAbi(["function quoteExactInputSingle((address tokenIn,address tokenOut,uint256 amountIn,uint24 fee,uint160 sqrtPriceLimitX96)) returns (uint256 amountOut,uint160 sqrtPriceX96After,uint32 ticksCrossed,uint256 gasEstimate)"]);
const SWAP = parseAbiItem("event Swap(address indexed sender,address indexed recipient,int256 amount0,int256 amount1,uint160 sqrtPriceX96,uint128 liquidity,int24 tick)");
const MINT = parseAbiItem("event Mint(address sender,address indexed owner,int24 indexed tickLower,int24 indexed tickUpper,uint128 amount,uint256 amount0,uint256 amount1)");
const BURN = parseAbiItem("event Burn(address indexed owner,int24 indexed tickLower,int24 indexed tickUpper,uint128 amount,uint256 amount0,uint256 amount1)");
const INC = parseAbiItem("event IncreaseLiquidity(uint256 indexed tokenId,uint128 liquidity,uint256 amount0,uint256 amount1)");
const DEC = parseAbiItem("event DecreaseLiquidity(uint256 indexed tokenId,uint128 liquidity,uint256 amount0,uint256 amount1)");

const fmt = (x: bigint, d: number) => Number(formatUnits(x, d));
const H = (t: string) => console.log("\n=== " + t);
const errMsg = (e: any) => String(e?.shortMessage ?? e?.message ?? e).split("\n")[0].slice(0, 140);

// Fetch ticks via multicall (full bitmap scan => complete tick set).
async function fetchTicks(spacing: number, block?: bigint): Promise<TickInfo[]> {
  const minW = Math.floor(Math.floor(-887272 / spacing) / 256), maxW = Math.floor(Math.floor(887272 / spacing) / 256);
  const words: number[] = []; for (let w = minW; w <= maxW; w++) words.push(w);
  const bm = await c.multicall({ multicallAddress: MC3, blockNumber: block, allowFailure: false,
    contracts: words.map((w) => ({ address: POOL, abi: poolAbi, functionName: "tickBitmap", args: [w] }) as const) });
  const idx: number[] = [];
  words.forEach((w, i) => { for (let b = 0; b < 256; b++) if ((bm[i] >> BigInt(b)) & 1n) idx.push((w * 256 + b) * spacing); });
  const ti = await c.multicall({ multicallAddress: MC3, blockNumber: block, allowFailure: false,
    contracts: idx.map((t) => ({ address: POOL, abi: poolAbi, functionName: "ticks", args: [t] }) as const) });
  return idx.map((tick, i) => ({ tick, liquidityNet: ti[i][1] })).sort((a, b) => a.tick - b.tick);
}

async function main() {
  const head = await c.getBlockNumber();
  console.log("chainId", await c.getChainId(), "head", head);
  const mcCode = await c.getCode({ address: MC3 });
  console.log("Multicall3 has code:", !!mcCode && mcCode !== "0x", "bytes", ((mcCode?.length ?? 2) - 2) / 2);

  // ---- 1. snapshot (pinned block so everything is consistent)
  H("1. snapshot @ block " + head);
  const bn = head;
  const [s0, liq, spacing, fee, d0, d1, b0, b1, aprod, apro] = await Promise.all([
    c.readContract({ address: POOL, abi: poolAbi, functionName: "slot0", blockNumber: bn }),
    c.readContract({ address: POOL, abi: poolAbi, functionName: "liquidity", blockNumber: bn }),
    c.readContract({ address: POOL, abi: poolAbi, functionName: "tickSpacing" }),
    c.readContract({ address: POOL, abi: poolAbi, functionName: "fee" }),
    c.readContract({ address: WHSK, abi: erc20, functionName: "decimals" }),
    c.readContract({ address: USDT, abi: erc20, functionName: "decimals" }),
    c.readContract({ address: WHSK, abi: erc20, functionName: "balanceOf", args: [POOL], blockNumber: bn }),
    c.readContract({ address: USDT, abi: erc20, functionName: "balanceOf", args: [POOL], blockNumber: bn }),
    c.readContract({ address: APRO, abi: aproAbi, functionName: "decimals" }),
    c.readContract({ address: APRO, abi: aproAbi, functionName: "latestRoundData", blockNumber: bn }),
  ]);
  const ref = Number(apro[1]) / 10 ** aprod;
  console.log("APRO answer", apro[1], "dec", aprod, "=> $", ref, "updatedAt", new Date(Number(apro[3]) * 1000).toISOString(), "ageSec", Math.floor(Date.now() / 1000) - Number(apro[3]));
  const s: PoolState = { sqrtPriceX96: s0[0], tick: s0[1], liquidity: liq, fee, tickSpacing: spacing, dec0: d0, dec1: d1 };
  const poolPx = sqrtX96ToPrice(s.sqrtPriceX96, d0, d1);
  console.log({ sqrtPriceX96: s.sqrtPriceX96, tick: s.tick, liquidity: liq, tickSpacing: spacing, fee, dec0: d0, dec1: d1 });
  console.log("pool price USDT/WHSK", poolPx, "vs APRO", ref, "dev %", ((poolPx / ref - 1) * 100).toFixed(3));
  const tvl = fmt(b0, d0) * ref + fmt(b1, d1);
  console.log("balances WHSK", fmt(b0, d0), "USDT", fmt(b1, d1), "TVL USD", tvl.toFixed(2));
  const t0 = Date.now();
  const ticks = await fetchTicks(spacing, bn);
  console.log("initialized ticks:", ticks.length, "scan ms", Date.now() - t0, "sum liquidityNet", ticks.reduce((a, t) => a + t.liquidityNet, 0n));
  console.log(ticks.map((t) => `${t.tick}:${t.liquidityNet}`).join("  "));

  // ---- 2. depth
  H("2. depth in band");
  for (const bps of [200, 100, 500]) {
    const d = depthInBand(s, ticks, ref, bps);
    console.log(`+-${bps / 100}% of APRO: WHSK ${fmt(d.amount0, d0).toFixed(2)} USDT ${fmt(d.amount1, d1).toFixed(2)} => $${d.usd.toFixed(2)}`);
  }

  // ---- 3. impact
  H("3. $ sell impact (WHSK -> USDT)");
  const mid = poolPx;
  const impact = (inUsd: number, out: number) => { const inW = inUsd / ref; return (1 - out / inW / mid) * 100; };
  const rows: any[] = [];
  for (const usd of [50, 200, 1000]) {
    const amtIn = BigInt(Math.round((usd / ref) * 1e6)) * 10n ** BigInt(d0 - 6);
    const mine = simulateSwap(s, ticks, amtIn, true);
    let q: any = null;
    try { q = (await c.simulateContract({ address: QUOTER, abi: quoterAbi, functionName: "quoteExactInputSingle", args: [{ tokenIn: WHSK, tokenOut: USDT, amountIn: amtIn, fee, sqrtPriceLimitX96: 0n }], blockNumber: bn })).result; } catch (e) { console.log("quoter err", errMsg(e)); }
    const mo = fmt(mine.amountOut, d1);
    console.log(`$${usd}: in ${fmt(amtIn, d0).toFixed(2)} WHSK | own out ${mo.toFixed(6)} USDT impact ${impact(usd, mo).toFixed(4)}% crossed ${mine.crossed} unfilled ${mine.unfilled}` +
      (q ? ` | quoter out ${fmt(q[0], d1).toFixed(6)} diffRaw ${mine.amountOut - q[0]} sqrtAfter match ${mine.sqrtPriceAfter === q[1]} ticksCrossed ${q[2]}` : ""));
    rows.push({ usd, amtIn });
  }

  // ---- 4. counterfactual
  H("4. counterfactual (own math)");
  for (const add of [0, 25, 50]) {
    const cf = add ? addPosition(s, ticks, ref, 200, add) : { state: s, ticks, L: 0n, tl: 0, tu: 0, inRange: false };
    const dep = depthInBand(cf.state, cf.ticks, ref, 200);
    const line = [`+$${add}`.padEnd(5), `L=${cf.L}`, add ? `ticks[${cf.tl},${cf.tu}] inRange=${cf.inRange}` : "", `depth±2% $${dep.usd.toFixed(2)}`];
    for (const usd of [50, 200, 1000]) {
      const amtIn = BigInt(Math.round((usd / ref) * 1e6)) * 10n ** BigInt(d0 - 6);
      const r = simulateSwap(cf.state, cf.ticks, amtIn, true);
      line.push(`$${usd}->impact ${impact(usd, fmt(r.amountOut, d1)).toFixed(3)}%`);
    }
    console.log(line.join(" | "));
  }

  // ---- 5a archive
  H("5a. archive test (eth_call slot0 at old blocks)");
  for (const back of [100n, 10000n, 200000n, 1000000n, 5000000n]) {
    try { const r = await c.readContract({ address: POOL, abi: poolAbi, functionName: "slot0", blockNumber: head - back }); console.log(`-${back}: OK tick ${r[1]}`); }
    catch (e) { console.log(`-${back}: FAIL ${errMsg(e)}`); }
  }

  // ---- 5b getLogs limits
  H("5b getLogs range limits");
  const probe = async (label: string, mk: (from: bigint, to: bigint) => Promise<any[]>) => {
    let best = 0n, firstFail = "";
    for (const n of [100n, 1000n, 5000n, 10000n, 20000n, 50000n, 100000n, 500000n, 1000000n, 3000000n]) {
      try { await mk(head - n, head); best = n; } catch (e) { firstFail = `${n}: ${errMsg(e)}`; break; }
    }
    console.log(label, "max ok span in test ladder:", best, firstFail ? "| first fail " + firstFail : "");
  };
  await probe("pool Swap/Mint/Burn", (f, t) => c.getLogs({ address: POOL, fromBlock: f, toBlock: t }));
  await probe("NPM Inc/Dec", (f, t) => c.getLogs({ address: NPM, events: [INC, DEC], fromBlock: f, toBlock: t }));

  // ---- 5c latency
  H("5c per-block multicall latency");
  const lat: number[] = [];
  for (let i = 0; i < 10; i++) {
    const t = Date.now();
    await c.multicall({ multicallAddress: MC3, allowFailure: false, contracts: [
      { address: POOL, abi: poolAbi, functionName: "slot0" }, { address: POOL, abi: poolAbi, functionName: "liquidity" }] });
    // APRO reverts "No access" when called from a contract (multicall), so it needs its own eth_call
    await c.readContract({ address: APRO, abi: aproAbi, functionName: "latestRoundData" });
    lat.push(Date.now() - t);
  }
  console.log("ms", lat.join(","), "median", [...lat].sort((a, b) => a - b)[5]);
  for (const back of [100n, 10000n, 100000n, 200000n]) {
    try { const r = await c.readContract({ address: APRO, abi: aproAbi, functionName: "latestRoundData", blockNumber: head - back }); console.log("APRO @-"+back, "px", Number(r[1]) / 1e8, "updatedAt", new Date(Number(r[3]) * 1000).toISOString(), "round", r[0]); } catch (e) { console.log("APRO @-"+back, "FAIL", errMsg(e)); }
  }
  const t1 = Date.now(); await c.getBlockNumber(); console.log("eth_blockNumber ms", Date.now() - t1);

  // ---- 5d counts 24h
  H("5d events last 24h (43200 blocks) + 6. positions");
  const span = 43200n;
  const chunk = BigInt(process.env.CHUNK ?? "5000");
  const count = { swap: 0, mint: 0, burn: 0, inc: 0, dec: 0 };
  const t2 = Date.now();
  for (let f = head - span; f <= head; f += chunk) {
    const to = f + chunk - 1n > head ? head : f + chunk - 1n;
    const [lg, nl] = await Promise.all([c.getLogs({ address: POOL, fromBlock: f, toBlock: to }), c.getLogs({ address: NPM, events: [INC, DEC], fromBlock: f, toBlock: to })]);
    const sig = (e: string) => keccak256(toHex(e));
    const tS = sig("Swap(address,address,int256,int256,uint160,uint128,int24)"), tM = sig("Mint(address,address,int24,int24,uint128,uint256,uint256)"), tB = sig("Burn(address,int24,int24,uint128,uint256,uint256)");
    for (const l of lg) { if (l.topics[0] === tS) count.swap++; else if (l.topics[0] === tM) count.mint++; else if (l.topics[0] === tB) count.burn++; }
    for (const l of nl) { if (l.eventName === "IncreaseLiquidity") count.inc++; else count.dec++; }
  }
  console.log("24h counts", count, "scan ms", Date.now() - t2, "(NPM counts are for all pools)");

  // ---- 6 positions: scan pool Mint/Burn from history
  let birth = 0n;
  try {
    let lo = 0n, hi = head;
    while (lo < hi) { const mid = (lo + hi) / 2n; const code = await c.getCode({ address: POOL, blockNumber: mid }); if (code && code !== "0x") hi = mid; else lo = mid + 1n; }
    birth = lo; console.log("pool code first seen at block", birth, "age blocks", head - birth, "~days", Number(head - birth) * 2 / 86400);
  } catch (e) { console.log("birth search failed", errMsg(e)); }
  const MAXCALLS = Number(process.env.MAXCALLS ?? "40");
  const from = birth || head - 500000n;
  const net = new Map<string, { owner: string; tl: number; tu: number; liq: bigint }>();
  let calls = 0, f = from;
  const t3 = Date.now();
  while (f <= head && calls < MAXCALLS) {
    const to = f + chunk - 1n > head ? head : f + chunk - 1n;
    const lg = await c.getLogs({ address: POOL, events: [MINT, BURN], fromBlock: f, toBlock: to }); calls++;
    for (const l of lg as any[]) {
      const a = l.args, k = `${a.owner}|${a.tickLower}|${a.tickUpper}`;
      const e = net.get(k) ?? { owner: a.owner, tl: a.tickLower, tu: a.tickUpper, liq: 0n };
      e.liq += l.eventName === "Mint" ? a.amount : -a.amount; net.set(k, e);
    }
    f = to + 1n;
  }
  console.log("scanned from", from, "to", f - 1n, "calls", calls, "ms", Date.now() - t3, f > head ? "(complete)" : "(INCOMPLETE)");
  H("6. net positions (Mint - Burn) by owner/range");
  const px = (t: number) => Math.pow(1.0001, t) * 10 ** (d0 - d1);
  let sum = 0n;
  for (const e of [...net.values()].filter((e) => e.liq > 0n).sort((a, b) => (b.liq > a.liq ? 1 : -1))) {
    sum += e.liq;
    const act = s.tick >= e.tl && s.tick < e.tu;
    console.log(`${e.owner} ticks[${e.tl},${e.tu}] $[${px(e.tl).toFixed(5)}..${px(e.tu).toFixed(5)}] L=${e.liq} ${act ? "ACTIVE" : "out-of-range"}`);
  }
  console.log("sum L of positions (all ranges)", sum);
}
main().catch((e) => { console.error(e); process.exit(1); });

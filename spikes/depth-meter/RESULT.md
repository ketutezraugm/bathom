# Depth meter spike, 2026-11-28, block 30,765,838 (chain 177)

Run: `npm i && npx tsx spike.ts` (math self-check: `npx tsx v3math.ts`). Raw output: `run3.log`.

| Item | Value |
|---|---|
| sqrtPriceX96 / tick | 22367789983567367461490 / -301620 (spacing 60, fee 3000) |
| Active liquidity | 1.4758e18 |
| Pool holds | 5,229,112.77 WHSK + 416,717.85 USDT |
| TVL (APRO $0.079928, USDT=1) | **$834,670** |
| Pool price vs APRO | 0.079705 vs 0.079928 (-0.28%) |
| Depth within +-2% of APRO | **$8,305** (58,720 WHSK + 3,612 USDT); +-1% $4,163; +-5% $20,621 |
| Sell $50 / $200 / $1000 WHSK impact (incl. 0.3% fee) | 0.312% / 0.348% / 0.537% |
| Own math vs QuoterV2 | identical to the raw unit, sqrtPriceAfter equal, 0 ticks crossed |
| + $25 position at +-2% (ticks -301800..-301380, L=4.24e15) | depth $8,329; $200 impact 0.347% |
| + $50 position | depth $8,353; $200 impact 0.347% |
| Archive | **Yes**: eth_call at -100, -10k, -200k, -1M, -5M blocks all OK |
| eth_getLogs max span | **5,000 blocks** (5,001 rejected "block range too large"), same for pool and NPM |
| Last 24h | 99 Swap, 0 Mint, 0 Burn, 0 NPM Increase/Decrease (any pool) |

Existing depth: only 4 ranges, all owned by the NPM. Full range (+-887220) holds L=1.4758e18 and is the only in-range liquidity today. Three narrow ranges ($0.081-0.161, $0.164-0.243, $0.100-2.0) all sit above the current price. Ranges came from the tick set (8 initialized ticks); per-tokenId owners need an IncreaseLiquidity scan (not done).

## Metering conclusion
Feasible. Per block you need: position range and liquidity (NPM `positions(id)` at that block, archive works), pool tick (slot0), APRO price. Live sampling: one multicall plus one APRO call per 2 s block is ~130 ms. After the fact: one hour is 1,800 blocks, so one getLogs for pool Swap (carries sqrtPriceX96/tick/liquidity) plus NPM events replays state with no per-block RPC. Fallback is 1,800 archive eth_calls.

## Gotchas
- APRO `latestRoundData` reverts "No access" when called from a contract (Multicall3 failed). Plain eth_call works, history too. An on-chain settlement contract may not be able to read it. Confirm whitelisting with APRO.
- APRO is sparse: updatedAt 11-28 02:47, 11-26 02:47, 11-23 22:29 (12 h stale now). "Within 2% of APRO" is anchored to a slow oracle.
- Pool is thin: ~1% of TVL sits within +-2%. A $25-50 position moves depth by 0.3-0.6% and impact by ~0.001 points, which is below noise.

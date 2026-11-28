# SPIKES (Phase 4 step 0)

Run 2026-11-28. Code in `spikes/<name>/`, each with a RESULT.md and run command. Throwaway; nothing here ships.

| Spike | Question | Result |
|---|---|---|
| a `vault-fork` | Can a mandate vault mint / rebalance / pull an HSKSwap V3 position via NPM 0xDF0A...cad5? | **Pass, 8/8** on a mainnet fork (Hardhat 2). Named reverts: BandTooWide, CenterOffOracle, StaleOracle, NotOperator, NotionalTooHigh, Paused. Gas: mint 611k, rebalance 573k, swap 126k. NPM ABI identical to Uniswap v3 |
| b `depth-meter` | Can depth within ±2% be metered per block from chain data, and does our capital change price impact? | **Metering: pass.** Own V3 swap math matches QuoterV2 to the raw unit. RPC is archive (5M blocks back), getLogs max 5,000 blocks, one multicall ~130 ms per block. **Premise: fail on WHSK/USDT**, see below |
| c `hsp-mcp` | Can a headless agent run the 8-tool HSP flow with its own EOA? | **Built, blocked.** MCP SDK 1.32.2 client, `pay.ts` with policy check, balance check, quote retry, journal + `resume.ts`. 403 (Cloudflare IP block) on /health, Streamable HTTP and SSE. Prior-edition repo swiftbotlabs/hsk-meter reports 14 HSP payments signed by plain EOAs, so no OKX wallet needed (unverified officially) |
| d `pool-map` | Which HSKSwap pools are genuinely thin? | 18 pools, **3 alive**, all full-range: WHSK/USDT $835k (±2% $8.3k), WBTC/USDT `0xd9EA...449A` $89k (±2% $0.9k, $200 impact 0.445% ex-fee, 11 swaps/7d), WETH/USDT `0xb92b...4C16` $83k (±2% $0.8k, 0.479%, 66 swaps/7d). Rest empty/junk (incl. stock tokens, USDC.e). Extra ±2% position on WBTC: +$50 -> 0.425%, +$500 -> 0.302%. WBTC pool $59.1k matches APRO BTC/USD $59.26k |

## Findings that change the plan

1. **WHSK/USDT 0.3% is not thin.** Pool holds 5.23M WHSK + 416.7k USDT = **$835k TVL** (USDT balance was $221k 30 days ago, $420k 7 days ago). Phase 1's "$1.5k" came from DefiLlama/GeckoTerminal, which don't track it. It is one full-range position, so only **$8.3k (1%) sits within ±2%**. A $200 sell moves price 0.048% (0.348% with fee). Adding $25-50 at ±2% changes impact by ~0.001 points. The "9% to under 1%" magic moment is false on this pool.
2. **APRO blocks contract readers.** `latestRoundData` reverts `No access` for contracts (SimpleReadAccessController 0xb22d...46bC). EOAs and plain eth_call work, history included. An on-chain mandate can't read APRO unless APRO whitelists our vault.
3. **APRO is slow:** 0.5% deviation / 24 h heartbeat, 12 h stale at test time. A staleness guard must allow >86,400 s, so it is weak; the deep pool's own TWAP is a fresher on-chain reference.
4. **The real HSKSwap problem is idle liquidity, not missing liquidity:** about $1M sits in three full-range positions, and ~1% of it is within ±2% of price. A concentrated position puts ~100x more of its capital to work near price, so $500 at ±2% adds what ~$50k of full-range adds there.
5. Market activity: 99 swaps / 24 h on WHSK/USDT, 0 mints or burns. Only 4 LP ranges exist, all via NPM.

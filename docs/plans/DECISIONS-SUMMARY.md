# Decisions summary (Phase 4, input to PRD + ARCHITECTURE)

Date 2026-11-28. Evidence: docs/research/SPIKES.md. User-approved where marked (U).

## Story (changed by spikes, U)
HSKSwap holds about $1M, almost all of it in three full-range positions, so about 1% sits within ±2% of price. Traders pay for depth that is idle. Projects that hire market makers pay retainers with no way to check the depth existed. Bathom runs both sides as agents: a market-making agent that keeps concentrated liquidity on **HSKSwap WBTC/USDT 0.3%** (`0xd9EA2cE468957Ba49cCC38C4758Ed6ecD561449A`, $89k TVL, $0.9k within ±2%) inside an on-chain mandate, and a client payment agent that meters that liquidity from the pool block by block and pays through HSP only for blocks where it was there. WETH/USDT is a second pool in Should.

Magic moment: "sell $200 of WBTC" shows impact with vs without our position (measured, about 0.445% to ~0.31% target with $200 at ±1%; real number measured in M1), a capital-efficiency line ("0.2% of the pool's TVL, N% of its depth within 1%"), the agent recentring with a reason, then the hourly report "held in 94% of blocks, paying 94%" reaching HSP payment-safe, and a paused hour paying 0 with no order created.

## Capital and mandate (U)
$100-200 on mainnet from a fresh wallet. Default band ±1% around the reference price; mandate caps: total width ≤ 400 ticks (±2%), band centre within 50 bps of reference, notional ≤ $250, swap ≤ $50 per arb with post-swap price no further from reference than before, stop-loss: vault value at reference price below 90% of the high-water mark lets anyone call `trip()` which pulls liquidity and pauses. Owner kill switch `pause()`.

## Price reference (U)
On chain: the WBTC/USDT pool's own 30-min TWAP (`observe`, cardinality 240 verified). APRO BTC/USD (`0x204ED500ab56A2E19B051561258E3A45c850360F`, 8 dec, 0.5%/24 h) blocks contract reads, so the agent reads it off chain as the fair-value signal and logs it; ask HSK/APRO to whitelist the vault, and if granted add an on-chain |TWAP - APRO| check. Supra pull = fallback.

## Tracks: both (U, Phase 2)
- **T1 (trading):** monitor pool + APRO + other pools each block; signals = oracle divergence, inventory skew, recent volatility; execute = rebalance and arb swap through the vault; arbitrage = pool vs APRO; risk = mandate + permissionless stop-loss + kill switch; conversational UI for positions, PnL and parameters.
- **T2 (payments):** the MM publishes signed payment terms (JSON at a well-known URL, EIP-191 signed by the MM operator key: price per depth-hour in USD, band, L_min, pay_to, merchant_name `Bathom`). The client agent pins the terms hash, meters, computes owed, checks its own owner mandate (per-hour and per-day caps, payee allowlist, terms hash) and pays via the HSP MCP 8-tool flow with its own EOA (spike c code). Over-cap pauses for the owner; owed 0 creates no order. HSP runs on QA testnet, vault on mainnet 177; labelled.

## Architecture shape
- **Contracts (Solidity 0.8, Hardhat 2, mainnet 177, verified on Blockscout):** `BathomVault` (from spike a, plus `swap`, `trip`, TWAP check, events with a reason hash). Metering and payment receipts as **EAS attestations** on the predeployed EAS `0x4200000000000000000000000000000000000021`: schema MeterHour {termsHash, fromBlock, toBlock, blocksInBand, blocksTotal, owedUsdMicros, meterVersion, samplesHash} and PaymentLink {meterUID ref, hspPaymentRequestId, hspTxHash, status}. No custom registry contract.
- **TypeScript monorepo (npm workspaces, Node 24, viem):** `packages/meter` (pure V3 math from spike b, per-block in-band check, counterfactual impact), `packages/contracts`, `apps/mm-agent` (block loop, deterministic policy, executes via vault), `apps/pay-agent` (hourly: terms, meter, mandate, HSP, attest), `apps/web` (Next.js: public view, operator console, chat route), `packages/verify` CLI (`npm run verify -- <attestationUID>` re-meters from public RPC and diffs).
- **LLM:** Claude `claude-opus-5-5` via `@anthropic-ai/sdk` Messages API, tool use, structured outputs, server-side fallbacks on. It only reads state and **proposes** changes; zod-validated and clamped to the mandate; the UI shows the diff; strategy params (inside mandate) apply on operator confirm, mandate changes need the owner's wallet signature. No tool moves funds. Eval set of 25 chat cases (expected proposal / refusal / injection attempt) with a scoring script.
- **Data:** Supabase Postgres: block samples (hourly rolled), actions feed, hourly reports, payments, proposals. RLS: public read on feed/report tables; writes via service role only.
- **Hosting:** Render: web service (paid, no sleep) + two background workers (mm-agent, pay-agent; separate keys, separate roles, like two companies). Operator hot key can only call operator functions; owner key stays cold (browser wallet).
- **Observability:** `/health` on web, worker heartbeats in DB shown on the page, Sentry free tier, Render health checks + an external uptime ping.
- **Demo mode:** replay a recorded hour from archive data, deterministic, labelled.

## Scope
- **Must (demo slice first):** vault live on mainnet with a real WBTC/USDT position; mm-agent recentring live with reasons; meter + counterfactual impact; hourly MeterHour attestation; pay-agent HSP flow (live once allowlisted); public view with impact slider and feed; verify CLI; kill switch + a reverted out-of-mandate tx on record; chat proposals; tests incl. fork tests.
- **Should:** open liquidity market (several MM terms, client picks; ERC-8004-style reputation from MeterHour history), WETH/USDT pool, APRO on-chain check, 24-48 h public run history.
- **Could:** CCIP depth sourcing, Supra pull. **Won't:** own token, profit/APY claims.

## Milestones (deadline 2026-12-03 11:00 WIB)
M1 demo slice 11-29 to 11-30 12:00 WIB · core-flow freeze 11-30 20:00 WIB (DESIGN-PLAYBOOK 12-01) · feature freeze 12-02 12:00 WIB · video + submission draft 12-02 · submit by 12-03 08:00 WIB.

## Top risks
HSP allowlist (fallback: Track 1 submission with HSP path code-complete, U) · APRO whitelist never comes (TWAP stands) · IL / BTC exposure on $200 (caps + stop-loss, labelled) · public RPC limits (second RPC + backoff) · low swap count on WBTC/USDT (11 / 7 d) means few fees; metering doesn't need trades · operator key on Render (limited powers).

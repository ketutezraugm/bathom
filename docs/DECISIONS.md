# DECISIONS

Short ADRs. Newest last. A change to a decision or to a core flow after the freeze gets a new entry (and a flag in HANDOFF's design section).

| # | Date | Decision | Why | Source |
|---|---|---|---|---|
| D1 | 11-28 | Idea: liquidity-for-hire MM agent + client payment agent that pays via HSP for metered depth; enter both tracks | Highest win-potential score (29/30); uses both tracks for real | IDEAS.md gate |
| D2 | 11-28 | Name `Bathom`, also the HSP `merchant_name` | Clear of conflicts; HSP aggregates by exact team name | PRODUCT.md gate |
| D3 | 11-28 | Retarget from WHSK/USDT to **WBTC/USDT 0.3%**; story is idle liquidity, not missing liquidity | Spikes: WHSK/USDT holds $835k (full range); ~1% of HSKSwap TVL is within ±2%; APRO has BTC/USD | SPIKES.md, user |
| D4 | 11-28 | Mainnet capital $100-200; default band ±1%, mandate cap ±2%; tighten to ±0.75% before adding capital if the impact cut measures under 20% | $50 barely registers; $200 at ±1% targets ~30% cut | user |
| D5 | 11-28 | On-chain reference = pool's 30-min TWAP; APRO read off chain; ask APRO to whitelist the vault | APRO reverts `No access` for contracts; pool cardinality 240 | SPIKES.md, user |
| D6 | 11-28 | Vault `swap` has size, cooldown, max deviation from TWAP and slippage caps, but no direction rule | TWAP converges to the pool price, so "toward reference" would block the arb; direction toward APRO is the agent's rule until APRO is on chain | PRD/ARCH review |
| D7 | 11-28 | `withdraw` scales the stop-loss high-water mark; `trip()` permissionless; TWAP-push griefing accepted (pauses only) | Withdrawals must never trip; stop-loss must not depend on the operator | ARCH review |
| D8 | 11-28 | Metering attested on EAS (predeploy) by the client's pay-agent key; no custom registry | Metering belongs to the payer; no extra contract to audit; EAS is a likely "recommended product" | DECISIONS-SUMMARY |
| D9 | 11-28 | Claude `claude-opus-5-5` proposes only; strategy params apply on operator confirm, mandate changes need the owner's wallet signature | Bounded autonomy (HashKey's stated philosophy); no prompt can move funds | DECISIONS-SUMMARY |
| D10 | 11-28 | TypeScript npm-workspaces monorepo, viem, Hardhat 2.30 (no Foundry), Next.js, Supabase, Render (web + 2 workers) | Spikes proved this toolchain on Windows; two workers keep the two-company separation | ARCHITECTURE.md |
| D11 | 11-29 | HSP allowlist via the public QA sheet (one new row per IP, never edit old rows); Render egress IPs added at T46 | Frances, 2026-11-29 | user |
| D12 | 11-29 | No GitHub Issues board; PROGRESS.md mirrors the plan | Solo; one tracker is enough | Phase 4 gate |
| D13 | 11-29 | `rebalance` carries one bounded ratio swap (<= half of max notional, 1% slippage vs reference, within 150 bps of TWAP); arb `swap()` keeps $50 + cooldown | Red-team: after a ±1% band goes out of range the vault holds one token; the $50 cap and 50 bps centre rule made a centred re-mint impossible | Phase 9 |
| D14 | 11-29 | Terms `l_min` defaults to $100 and must be at most 75% of deployed notional | The $150 example exceeded a $100 deployment, so no block would ever count | Phase 9 |
| D15 | 11-29 | Verify runs as `npm run verify -- <uid>` from a clone; npm publish optional and HUMAN-CONFIRM | `npx bathom-verify` implied publishing a package, an outward action nobody planned | Phase 9 |
| D16 | 11-29 | Payer EOA holds mainnet HSK too (EAS attestations on 177) besides QA USDC | Attestations are mainnet txs | Phase 9 |
| D17 | 11-29 | pay-agent runs on a ~$5 VPS with a fixed IP, added to the HSP QA sheet | Render fixed outbound IPs need Pro+ ($100/month) | Phase 9, user |
| D18 | 11-29 | Supabase Free, watched by the hourly smoke test; upgrade only on a pause | Free pauses after a week idle; agents write every block | Phase 9, user |
| D19 | 11-29 | Liquidity-by-price chart on the public page is Must (T50) | Clarity was the weakest rubric score; the idle-liquidity story needs one picture | Phase 9, user |
| D20 | 11-29 | Adopt all win levers: HSP live gate with 3+ real metered payments by 12-01 12:00 (T53); outside client runs our pay-agent with their own key (T51); run history promoted to Must (T52); open market (S4) starts 12-01 18:00 only if M2b is done | Raise Track 2 odds (10% mocked to 35% live) and answer "you pay yourself"; prove unattended operation | Phase 10, user |
| D21 | 11-29 | TypeScript pinned to 6.0.3, not 7.0.2 | typescript-eslint 8.74 supports TS < 6.1 only, and TS 7 (native port) has no classic compiler API for eslint or Next type checks | T01 |
| D22 | 11-29 | Vault view is `referencePrice()` (`reference` is a reserved Solidity word); `rebalance` takes a trailing `bytes32 reasonHash` for the `Rebalanced` event; a 400-tick cap allows at most 360 ticks on spacing 60 | Compiler and pool facts found in T02 | T02 |
| D23 | 11-29 | Vault constructor takes `owner` first (`owner, npm, router, pool, operator, mandate`); pause events are `VaultPaused`/`VaultUnpaused`; `hwm` is set at the first mint; `withdraw` scales `hwm` by the share of value removed; `stopLossBps <= 10000` enforced | The operator key deploys while the owner stays in a browser wallet; `Paused` is already the error name; ratio scaling keeps a withdrawal from tripping the stop-loss | T04 |
| D24 | 11-29 | Chat proposals: band width above the mandate (up to 1,000 ticks) becomes `needs_owner_signature`; USD and bps params above the mandate clamp to it with `clamped: true`; `recentre_threshold_bps` is capped by `maxCenterDevBps` and `arb_threshold_bps` by `maxSwapDevBps` (`unverified` mapping); `pool` is always refused until S2 | The plan's examples (width 600 needs a signature, notional 1,000 clamps to 250) only fit a per-param rule | T27 |
| D25 | 11-29 | Hour replay target relaxed from 60 s to 120 s; the reference tick is rebuilt exactly from Swap ticks and block timestamps plus one archive `observe` (no per-block `observe`) | The public RPC caps at about 27 items/s and 50 per batch, so 1,800 block headers take about 91 s; the pay-agent runs hourly, so 91 s is fine. A paid or second RPC should bring it under 60 s | T12 |

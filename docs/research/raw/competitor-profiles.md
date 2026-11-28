# Competitor profiles: HSK Chain Horizon (Seoul)

Snapshot 2026-11-28. Public GitHub (gh) only: README, file tree, commit dates. No code copied, nobody contacted. Judgements about "real vs mocked" come from each README's own claims plus the file tree; I did not run anything. Criteria shorthand: COMP completeness, LOGIC logical clarity, TECH technical rationality, IMPL practical implementability, MAIN mainnet deploy, RISK risk controls.

All 8 listed repos were non-empty and relevant, so no swaps. One caveat: clerk-it is only 5 files (static dashboard; engine is private).

**Key pattern: pre-opening reuse.** horizon-hack-flow, Sealed, bountypilot-hsp, catch-fake-invoices, automatic-trading-agent were created 2026-10-24 to 11-02 and their READMEs say "Mumbai Edition" or "India". Their last pushes are 2-3 Nov. DoraHacks build IDs also split: 50xxx (Mumbai era, e.g. Flow = build/50869) vs 51xxx-52xxx (Seoul). Expect these to be resubmissions of earlier work. If Seoul rules require work started after 2026-11-20, they are vulnerable; check the rules page. Either way, they set the polish bar.

---

## Track 1 (AI Agent Trading on HSKSwap)

### 1. AceVikings/horizon-hack-flow ("Flow")  [strongest trading repo]
- **Idea**: "Agentic trading environment": 16 MCP tools (pool/oracle data, quotes, charts, backtest, propose/execute, signed journal) around any LLM; a PolicyVault holds funds and the agent can trade within limits but never withdraw.
- **User**: retail/pro traders who want an always-on agent with a known worst case.
- **Stack**: TypeScript pnpm monorepo (daemon, CLI, desktop, cloud, worker, site, packages/mcp, oracle, backtest), Foundry contracts, Supra + APRO oracles, Claude via MCP.
- **Track**: 1 (HSP payments optional, off trade path).
- **Progress**: created 10-24; 261 commits (100 sampled: 52 on 11-02, 48 on 11-03, so burst-heavy); 1 contributor; deployed site flowverse.cloud; demo video 2:33; DoraHacks build/50869.
- **Chain**: testnet 133 vaults, source verified on Blockscout and Sourcify. Mainnet 177 explicitly "Next".
- **Real vs mock**: real HSKSwap pools and QuoterV2/SwapRouter02 on testnet; real Claude trader ran a 71-minute unattended run, journal committed. Price gap for the profitable trade was staged by the team (honestly disclosed). HSP optional, "needs access from HSP ops".
- **Quality**: 148 contract tests, fork test against real pools, rogue-key test (7 attacks reverted), SPEC/SECURITY/JUDGE docs, bloat check script. Best engineering in the field.
- **Polish**: judge guide, evidence docs, track-mapping table, video, brand lockup.
- **Strengths**: COMP, TECH, RISK (guardian pause, oracle age, hardware-wallet owner plan), LOGIC (explicit track table).
- **Weaknesses**: no mainnet; scope sprawl (desktop app, cloud, passkeys) is hard to demo in 3 minutes; possible eligibility issue (pre-opening, Mumbai).

### 2. sreenivasivbieb/automatic-trading-agent ("Krono / AEGIS")
- **Idea**: research workspace plus AEGIS loop (monitor, signal, risk, execute) for HSKSwap; paper on live mainnet data, signed testnet lifecycle (commit, guarded swap, reveal) with a DecisionLog contract.
- **Stack**: Python agent + backend, Solidity (AegisVault, BandedTwapOracle, DecisionLog), React front end, CI workflows, Docker. 573 files, 25 MB.
- **Progress**: created 11-02; 74 commits over 10-28..11-03; 1 contributor; no hosted demo (`make demo` local).
- **Chain**: testnet 133 addresses and tx proofs; README states "no public mainnet deployment is claimed".
- **Real vs mock**: reads real mainnet pools; execution is paper; testnet proof is 2 decisions (one stale-quote rejection, one 0.005 WHSK swap). Loop has "no closed arbitrage cycle" in the configured graph (honest).
- **Quality**: 449 Python tests + 52 browser tests; decision verifiability via `make verify-decision`.
- **Strengths**: verifiable decision log, depth, honesty about limits.
- **Weaknesses**: no hosted URL, no mainnet, tiny live proof, local-only demo, pre-opening.

### 3. Black-Samson/kairox  [strongest fresh-in-window repo]
- **Idea**: autonomous spread/mean-reversion terminal for HSKSwap vs CEX reference (Gate/MEXC/CoinGecko), KairoxVault enforces trade cap, loss cap, only owner withdraws, keccak decision hash in TradeExecuted events, chat copilot that can only propose clamped settings.
- **Stack**: Next.js 15, TS, viem/wagmi, Privy v3, lightweight-charts, Hardhat Solidity 0.8.24; headless worker script.
- **Progress**: created 11-26; 75 commits (54 on 11-25, 4 on 11-27, 17 on 11-28), still active; 1 contributor; live at kairox-beta.vercel.app.
- **Chain**: no deployments file in repo; mainnet is documented as "going live" steps only. Contract tests 17 passing. Mock quoter/router for testnet.
- **Real vs mock**: real on-chain quotes; demo replay + judge sandbox with 1,000 simulated USDT; live path unproven.
- **Quality**: clean separation (deterministic risk engine, LLM can't trade), "Honest limitations" section, CLAUDE.md.
- **Strengths**: LOGIC, IMPL (judge demo in 3 minutes), onboarding via Privy, RISK.
- **Weaknesses**: no deployed vault visible; mainnet not shown; this "vault + chat copilot" shape is the crowded norm.

### 4. liam1024-tech/arbguard
- **Idea**: two-pool WHSK/USDT (0.05% vs 0.30%) round-trip arbitrage with per-block DecisionRecord (FIRE/SKIP) and a pure-function risk guard with compile-time ceilings and a latching kill switch.
- **Stack**: TypeScript, Docker/compose, dashboard + SSE + chat parser (optional Claude tool-calling), 18 test files.
- **Progress**: created 11-28; 44 commits, all pushed in one 25-second burst (history imported, not cadence). 1 contributor; no hosted demo.
- **Chain**: testnet 133 only; one real loop with 5 confirmed txs, kill switch then latched. Explicitly says edge comes from thin pools and may not exist on mainnet.
- **Real vs mock**: real txs on testnet; risk guard is off-chain (no vault contract).
- **Strengths**: risk logic quality, decision trail, honest write-up, demo script + submission notes in docs.
- **Weaknesses**: off-chain guard (a key leak bypasses it), testnet-only, no URL, single strategy.

### 5. Godson-droid/clerk-it
- **Idea**: tournament of four paper-trading "clerks" (bands 75/125/200/350 bps vs 1h TWAP) on one WHSK/USDT pool, priced through real QuoterV2 with real gas; only the leader (after 5 closed trades and positive net PnL) may trade live at 10 USDT via ClerkVault (25 USDT max, 5 USDT daily loss, 1h cooldown).
- **Stack**: static HTML dashboard on GitHub Pages; Python engine (private; `sync_data.py`, `publish.py`); data refreshed every 15 min.
- **Progress**: created 11-24; 375 commits, but these are bot commits (44 on 11-27, 56 on 11-28 in the sampled 100) from the data publisher; 1 contributor; demo godson-droid.github.io/clerk-it.
- **Chain**: pool address only (mainnet Blockscout link); page says ClerkVault "not deployed yet, pending funding". Leader currently null; clerk A is -0.95 USDT over 1 trade.
- **Real vs mock**: real mainnet pool prices and quotes; shadow fills only; no live trade.
- **Quality**: no contract, no tests in repo. Commit count is inflated.
- **Strengths**: an original framing (earned promotion, frozen rules, hash-chained log), honest costs, live data.
- **Weaknesses**: vault absent, so RISK and MAIN unproven; engine not inspectable; low trade count.

### Cluster read, Track 1
Of the ~48 trading repos in the list, the dominant shape is "LLM or chat copilot + guardrail vault + spread/mean-reversion on WHSK/USDT". Most are 1-10 commit scaffolds created 11-26 to 11-28.

---

## Track 2 (Agent Payments, HSP / x402 mandates)

### 1. theyuvan/Sealed  [strongest payments repo on depth]
- **Idea**: "private spending authority": the buyer LLM holds no budget; a separate non-LLM Vault holds sealed rules, generates offers, and proves each spend with a Groth16 ZK proof verified on chain; funded via HSP; released on verified delivery. Frames four problems (leak, overspend, bargaining pattern leak, paid-not-delivered) with cited incidents (Freysa, AIXBT).
- **Stack**: Circom circuit, Foundry contracts (MandateRegistry, SessionEscrow, SpendVerifier), TS backend (vitest, 6 attack e2e tests), Next.js frontend, Vercel demo sealed-olive.vercel.app.
- **Progress**: created 10-26; 57 commits over 10-26..11-02; 3 contributors; HANDOFF.md and Task.md left in repo.
- **Chain**: testnet 133 deployed; mainnet files `deployments/{133,177}.json` but README claims testnet only.
- **Real vs mock**: ZK proofs and contracts real on testnet; **HSP is a local stand-in** (`HSP_LOCAL_STANDIN=1`) that "refuses to run on chain 177"; real HSP client/hosted-MCP route written but not re-run end to end; token is its own dUSDC.
- **Strengths**: most original idea in the field, TECH, RISK, thorough threat model, honest tables.
- **Weaknesses**: ZK is heavy for a judge to grasp in 3 minutes; HSP not truly exercised; Mumbai-era submission.

### 2. kinnuworks/catch-fake-invoices ("InvoiceGuard")
- **Idea**: AI agent checks a supplier's signed invoice (signature, known wallet, order match, duplicate, hidden PDF prompt-injection) before a human-approved HSP payment; supplier agent asks HSP if funds arrived before delivering; decisions recorded on chain.
- **Stack**: Next.js app (vitest), Foundry InvoiceLedger, Anthropic API review, agent card at /.well-known, `POST /api/v1/check` for other agents.
- **Progress**: created 11-01; 33 commits over 11-01..11-02; 1 contributor; live useinvoiceguard.vercel.app + /proof page + YouTube video + GIF.
- **Chain**: **mainnet 177 InvoiceLedger deployed and source-verified** (record-only, holds no tokens); testnet ledger for the live button.
- **Real vs mock**: real HSP payments, 30 in all, but on Ethereum Sepolia with test USDC (organiser-set test network), all `payment-safe` and none final. States plainly: "HSP's live networks are all test networks". 5 real HSK mainnet payments bypass HSP.
- **Strengths**: clearest user story, best demo UX (30-second try), real HSP flow with attribution, mainnet contract, human-in-the-loop.
- **Weaknesses**: pre-opening, "India" URL; mainnet contract only records; no mandate/x402 use.

### 3. thebunnygoyal/bountypilot-hsp
- **Idea**: buyer-side payment agent that independently verifies delivered work (file hash, real `node --test` acceptance run, ffprobe) before paying via the HSP MCP flow; no order is created on FAIL.
- **Stack**: Node.js, 53 tests, EIP-712 via noble libs, streamable-HTTP MCP client, two demos (`demo`, `demo:compute`).
- **Progress**: created 11-02; 48 commits all on 11-02 (2 hours); 2 contributors; no hosted demo (docs/index.html).
- **Chain**: none.
- **Real vs mock**: implements the documented HSP MCP tool sequence (get_chain_config, create_order, prepare_payment, finalize_payment, submit_payment, query_payment) against a **mock server**; live QA unverified (403, IP allowlist). Shows an unusually exact real-vs-simulated table.
- **Strengths**: most faithful HSP MCP orchestration, logic clarity, honest.
- **Weaknesses**: no chain, no live HSP, no UI; "built on private BountyPilot started 10-25".

### 4 to 6 (in-window, shallow-read from list only)
- **vektorG/hsp-a2a-firewall**: spending firewall around HSP MCP, 15 commits, 2 contributors, GitHub Pages demo. Likely the best in-window payments repo with real HSP MCP framing.
- **morelucks/chessxu-ai** (proofpay): AI-to-AI services, verified delivery, HSP settlement, 22 commits, Vercel demo.
- **cocvn157/mandaterail-hsp**: EIP-712 mandates plus x402 gatekeeper plus settlement vault, 10 commits, the only multi-protocol (HSP + x402 + A2A) build besides hashflow-a2a.

### Cluster read, Track 2
~40 repos. Dominant shapes: "A2A escrow settled by an EIP-712 payment mandate" (settletable, mandatesettle, hsk-escrow, agentpay-escrow, aan192, catalysdrop, devbox-zero-ops, mandatepay x2, agentmandate-hsk, verisettle), and "spend-cap allowance / session key for agents" (agentpay-hsk, agentvault-hsk, hsp-a2a-firewall, agentpay-relay). Most are 1-10 commit scaffolds with a "local HSP" mock.

---

## Competitive map

### Track 1: crowded
- LLM/chat copilot plus guardrail vault, mean-reversion or spread on WHSK/USDT (kairox, leash x3, sentinel x5, keel, guardrail/kharon, arbiter, meridian, guardian, glassbox).
- Paper-first with on-chain vault (hsk-agent, rowan, glassbox, arunika).
- CEX-vs-HSKSwap spread/arbitrage (spreadhawk, spreadpilot, horizon-arbiter, kimchi-basis, nunchi/WaydeWan, arbguard).
- "Agent can't override its limits" is the headline of nearly everyone.

### Track 1: white space
- Execution quality as the product (size to measured depth: fathom-hsk is nearly alone; preflight-hsk too).
- Multi-pool or routing across the 0.05/0.30/1% tiers, LP management, or non-spot actions.
- Post-trade attribution/audit that a third party verifies (only AEGIS and Kairox hash decisions).
- Genuine **mainnet** vault with real small-size trades and a public tx record: only glassbox/leash (Tharun2075) claim mainnet; none verified by me.

### Track 2: crowded
- Escrow plus EIP-712 mandate plus delivery gate (see cluster above).
- Spending caps/allowances for agents.
- "Verify before pay" (bountypilot, invoiceguard, proof-gated-payee, chessxu).

### Track 2: white space
- **Real HSP MCP calls end to end.** Nearly everyone mocks it. Only InvoiceGuard has real payments (on Sepolia). A working call against the live HSP/x402 test endpoint with receipts is differentiating.
- x402 pay-per-request with mandates (only hashflow-a2a, mandaterail-hsp, hsk-meter touch it).
- Recurring/subscription mandates, multi-party splits (Tandem alone), refunds/disputes, reconciliation or accounting for agent spend.

### Field strength
- **Track 1: strong and deep at the top, thin in the middle.** ~48 repos, 5 or so with real engineering (Flow, AEGIS, Kairox, ArbGuard, clerk-it), the rest same-day scaffolds. Hardest track to stand out in; the top is credible on risk controls.
- **Track 2: weaker field.** ~40 repos, but only Sealed, InvoiceGuard, bountypilot and maybe hsp-a2a-firewall go beyond a mocked escrow. Real HSP use is the clear gap, though HSP access constraints (IP allowlist, test networks only) limit everybody.

### What "polished" looks like here
1. Hosted demo URL plus a 2-3 minute video; a "30-second try" path needing no wallet.
2. README with an explicit track-requirement table mapping each criterion to a file or link.
3. A "what is real vs simulated" table and "Honest limitations" section; the top repos all have one.
4. Deployed contracts with source verified (Blockscout/Sourcify) and tx links for each safety claim (stale-quote reject, rogue-key revert).
5. Tests in the hundreds, a judge guide, and decision logs (hash-committed) so "why did it trade" is answerable.
6. On-chain, not prompt-level, limits that the agent key cannot widen.
7. Missing across almost all: mainnet execution, and live HSP.

---

## One-line takes: other in-scope repos

Trading
- **leash-hsk-agent (Mofofk)**, 29 commits: contract-enforced limits "AI cannot override"; vault-with-guard archetype.
- **leash-hsk (SuperPhant)**, 20 commits, 2 contributors: onchain mandate (caps, frequency, stop-loss); tagged both tracks.
- **glassbox / leash (Tharun2075)**: claim contract on HSK mainnet, Cloudflare Pages demos, 26-29 commits; check whether mainnet is real.
- **hsk-guardrail (Kharon, rmndkyl)**, 26 commits: agent that refuses to trade, with on-chain proof it was right; fresh angle on risk.
- **Clodds-HSK**, 18 commits, demo: NL control, six strategies; pre-opening.
- **omega-ai-app**, demo: DEX plus agent platform with 0G storage; pre-opening, sprawling.
- **sentinel-hsk (GHEA12)**, 10 commits: hard on-chain rails (per-trade cap, daily limit).
- **fathom-hsk**: sizes trades to measured pool depth; execution-quality angle.
- **kimchi-basis / preflight-hsk**: cost-check before trade, refuses when costs eat the gap.
- **WaydeWan/HSK-Agent (Nunchi)**: times trades to HSKSwap lag behind exchanges; 10 commits, DoraHacks build/52076.
- **spreadpilot-hsk**: CEX-DEX spread, TWAP splitter, chat risk rails; Pages demo.
- **tap-lounge-hsk**, 15 commits: voice trading agent on HSKSwap; novel input mode.
- **horizonquant-hsk / hsk-basisflow-agent**: EIP-712 session-key vaults; similar template.
- **hsk-agent-trader (anggadwy82)**: HSKSwap + Supra oracle + vault, testnet.
- **keel-hsk**: KeelVault plus chat approval UI.
- **horizon-trader (matrixneoaiagent)**: Pages demo; risk-first, generic.
- Remaining ~25 (sentinel x5, hsk-agent-trader x3, nala, arunika, rowan, lana, etc.): same-day scaffolds, 0-10 commits; ignore.

Payments
- **hsk-meter**, 40 commits: per-request USDC.e payment on HSK mainnet, x402-like; pre-opening.
- **tollgate**: pay-per-call escrow for agents; no demo.
- **hashflow-a2a**: conditional escrow, x402 v2 mandates, metered streaming.
- **mandaterail-hsp**: fail-closed mandates plus x402 gatekeeper; multi-protocol.
- **Tandem**: one HSP payment split to an agent team; unique but 4 commits.
- **hsk-proof-gated-payee**: verifier agent gates escrow; contract on testnet explorer.
- **once-hsk**: idempotent HSP payments after crash or lost reply; sharp problem, 4 commits.
- **agentpay-relay**: spend policy plus human approval, 2 contributors.
- **bothire-hsk-settlement**: agents hire agents over HSP; domain bothire.io, 3 commits.
- **hsk-signoff**: clinical sign-off as payment authorization (also CareMandate on gallery).
- **concord-a2a / hsk-a2a-settlement**: fair-dealing A2A trade protocol, gasless EIP-3009 escrow; pre-opening, tagged both tracks.
- **settletable, mandatesettle, hsk-escrow, aan192, agentpay-escrow, agentsettle-hsk/-mini, mandatepay x2, agentmandate-hsk, verisettle, agentpay-hsk, agentvault-hsk, settlebridge, settleagent-hsk, hsk-a2a-pay**: escrow/mandate/allowance template, 1-10 commits.

Out of scope or unclear: horizon-hack-flow (covered), charter, hundi, Hsk_chain, Credence-Clear, bill-ion-hsk, hsk-chain-agent, PrivateHsp (no descriptions; PrivateHsp mentions HSP, unprofiled), meridian-network.

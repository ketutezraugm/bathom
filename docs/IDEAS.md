# IDEAS (Phase 2)

Inputs: RECON.md (winning bar = Nalvis-HSK / All Agent ID), COMPETITORS.md (white space), measured chain facts (HSKSwap WHSK/USDT 0.3% pool live, about 50 swaps per 4 h, price matches APRO; whole-chain DEX TVL about $1-2k; HSK about $0.08; deploy about 1 HSK).

## Pass 1: 23 ideas

T1 = trading track, T2 = payments track. ★ = feels too big for the time.

1. **Liquidity-for-hire MM agent (T1+T2) ★.** For token projects on an empty DEX. An AI market-maker quotes concentrated liquidity on HSKSwap around the oracle price inside an on-chain mandate. The client's paying agent measures delivered depth from the pool itself and pays through HSP only for depth that was really there. Magic: drag a "sell $200" slider and watch price impact fall from 9% to under 1% because our agent is the depth; then an hour where depth failed gets paid 0, with proof. Hard: V3 LP vault with enforced mandate, inventory-skewed quoting, verifiable depth metering, the full HSP flow.
2. **Agent clearing house (T2) ★.** For agent economies paying each other thousands of times a day. Signed IOUs are netted multilaterally, so 40 obligations become 6 HSP payments, with collateral and a default waterfall. Magic: the obligation graph collapses live, then a defaulting agent is liquidated. Hard: netting with signed obligations, collateral contract, net legs through HSP.
3. **Agent OTC desk with DvP (T1+T2).** A trading agent too big for the pool runs an RFQ among MM agents. The asset leg sits in escrow, and the cash leg moves via an HSP mandate; the contract releases on payment proof. Magic: best quote wins, delivery-versus-payment completes. Hard: RFQ protocol, escrow keyed to the HSP payment_request_id, mainnet/testnet split.
4. **Prop firm for AI agents (T1+T2).** Agents pass a paper evaluation, get a funded vault with limits, and profit splits settle both ways via HSP. Magic: an agent "gets funded" live. Hard: evaluation engine, per-agent vaults, payouts. Overlaps clerk-it and Avow.
5. **Manipulation honeypot (T1).** On a $1.5k pool, $20 moves price 10%. We attack our own bot live; the naive agent takes the bait and ours refuses (oracle divergence). Stronger as a component of 1 than standalone.
6. **Tokenized-stock weekend-gap agent (T1).** Trades Stove RWA stocks on HSKSwap around market closures. Blocked by unknown liquidity in those pools.
7. **CCIP cross-chain liquidity agent (T1) ★.** Sources depth from Base via CCIP when HSKSwap is too thin; on-message with the 11-18 HSK x Base collaboration. CCIP latency is minutes, so it's demo-risky.
8. **Intent auction with solver agents (T1+T2) ★.** Users sign intents and solver agents compete across 4 HSK DEXes; solver fees go through HSP.
9. **Agent insurance underwriter (T1+T2).** Premiums are priced from a trading agent's on-chain risk mandate (tighter stop = cheaper) and paid via HSP mandates; claims are paid out. Claims need a truth oracle.
10. **Agent credit bureau (T2).** Scores from HSP payment history (EAS attestations) unlock pay-later mandates.
11. Subscription / intent mandates for agents (T2). Crowded (All Agent ID shape). **Dropped.**
12. **Agent dispute court (T2).** Bonded disputes and arbiter agents; refunds HSP lacks.
13. Travel Rule for agents (T2). Japan 1st already did KYT/AML gating. **Dropped.**
14. **Agent dark pool (T1).** Crosses agent orders at the oracle mid; the residual goes to HSKSwap. HSP fits only for fees, which would be token use.
15. Decision replay notary (T1). AEGIS and Kairox already hash decisions. **Dropped** as a headline; it's a component.
16. LLM strategy committee fund (T1). A chat-bot variant. **Dropped.**
17. **Liquidity-health oracle (T1+T2).** Publishes manipulation-cost attestations for HSK pools, sold to lenders via HSP. Pay-per-call shape.
18. Gas sponsor agent (T2). Thin. **Dropped.**
19. **Merchant treasury agent (T1+T2).** A HashKey merchant's agent converts HSP receipts on HSKSwap within limits. Mild.
20. Agent accounting/reconciliation (T2). White space but a dull demo. **Dropped.**
21. Compute marketplace pay-per-use (T2). The x402 router pattern. **Dropped.**
22. **Watcher bounty kill switch (T2).** Independent watchers are paid via HSP for catching a misbehaving agent and pausing it.
23. DAO bounded treasury (T1). The Sentinel Treasury pattern. **Dropped.**

## Finalists (win potential only)

| # | Idea | Impact | Magic | Original | Judge/sponsor fit | Prize stack | Depth | Total /30 | idea-reality |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Liquidity-for-hire MM + SLA-metered HSP pay | 5 | 5 | 4 | 5 | 5 | 5 | **29** | 97 (keyword false positive: top hits are marketing repos; nearest real match is an order-book MM simulator) |
| 3 | Agent OTC desk with DvP | 4 | 3 | 4 | 5 | 4 | 4 | 24 | 12, no matches |
| 2 | Agent clearing house | 3 | 4 | 5 | 4 | 2 | 5 | 23 | 14, no matches |
| 4 | Prop firm for AI agents | 3 | 4 | 3 | 3 | 4 | 3 | 20 | 13, no matches |

**Ambition floor (beats Nalvis / All Agent ID?)**
- 1: yes. It carries their whole trust stack (mandate vault, kill switch, receipts, mainnet) *and* does something they didn't: it changes the chain's market (measurable depth) and pays across agents for verified on-chain work.
- 3: yes, if DvP is atomic in a judge's eyes. The two-network split makes that hard to show.
- 2: yes on originality, but the agent economy it nets is simulated, so impact reads as speculative.
- 4: borderline. Promotion-by-track-record has been done (clerk-it, Avow).

## Pass 2: make it buildable

| # | How the hard part gets built in time | Demo slice (hard part first) | Hard blockers |
|---|---|---|---|
| 1 | V3 math from the official Uniswap libs (TickMath/LiquidityAmounts); HSKSwap NPM `0xDF0A...cad5` verified; APRO HSK/USD + pool TWAP for fair value; deterministic quoter with the LLM proposing params inside a clamp; depth meter = a pure function over pool tick data that anyone can re-run; HSP via the MCP 8-tool flow | Mainnet vault holding a real LP position, agent recentring it live, depth meter + one SLA-metered HSP payment | HSP allowlist (ops). Small real IL risk on our capital (labelled) |
| 3 | RFQ over HTTP between agents; escrow on HSK testnet where the HSP QA USDC lives | One RFQ, one DvP on testnet | Trading track needs HSKSwap on mainnet, so the demo spans 2 networks |
| 2 | Netting = min-cost flow on a small graph; obligations as EIP-712 | Graph collapse + 1 net HSP leg | None, but the demand story is simulated |
| 4 | Paper evaluation over pool quotes; vault per agent | One promotion + payout | None |

Risks written as risks (not scores): solo build, about 4.5 days; HSP ops lead time; mainnet capital; the thin pool means any agent trade moves price.

## Pick: #1

**Pitch.** HSK Chain's main DEX holds about $1.5k, so a $200 trade moves the price by several percent and any token launched there trades into air. Projects fix this by hiring market makers on a monthly retainer, then have no way to check whether the depth they paid for existed. We built both sides as agents. The market-making agent runs concentrated liquidity on HSKSwap around the oracle price, under an on-chain mandate it can't exceed: range width, notional, inventory limits, a stop-loss that pulls liquidity, and an owner kill switch. The client's payment agent reads the market maker's payment terms (price per hour of depth within ±2%), measures what was delivered straight from the pool block by block, and pays through HSP only for the depth that was really there, with the measurement committed on chain.

**Magic moment.** One screen, live on mainnet. A "sell $200 of WHSK" slider shows price impact with our agent's liquidity (under 1%) and without it (about 9%). Then we push the pool off-oracle and the agent recentres, capturing the arbitrage. At the hour mark the payment agent says "Depth held in 94% of blocks, paying 94% of the fee", and the HSP payment reaches payment-safe on screen. The next hour, the MM was paused, and the payment agent pays 0 and shows why.

**Why it beats the alternatives and the field.** Twenty-plus rivals build "an agent that trades safely". This one makes the chain's market measurably better, which is HashKey's actual problem (whole-chain DEX TVL is about $1.2k). It uses both tracks for real: Track 1's spread/arbitrage, stop-loss and conversational controls; Track 2's "receiving agent's payment terms -> Payment Mandate -> HSP Gateway", with the amount computed from on-chain evidence. That's the gap COMPETITORS names twice: LP/execution quality and real HSP.

**Unfair advantage.** We'd be the only entry with a live mainnet position that changes a public pool's depth. Any judge can check it on app.hskswap.com or Blockscout without trusting our UI. With your capital, $20-50 is a meaningful share of this pool.

**Grand-prize level looks like:** a mainnet vault with verified source; a 24-48 h public live feed of every recentre and its reason; a tx link per safety claim (an out-of-mandate range reverts; the kill switch pulls liquidity); a re-runnable depth meter script; 3+ real HSP payments of metered amounts including one partial and one zero; tests incl. a mainnet fork; an honest-scope table; a site + X account + roadmap.

### Safety check: is there a bolder version?

**Bolder: an open liquidity market.** Token projects post SLA contracts, several MM agents bid, payment agents stream HSP payments hourly, depth attestations go to EAS, and each MM builds an ERC-8004-style reputation from its SLA history (HSP calls itself an "explorer of ERC-8004"). This is the pick plus an RFQ/bidding layer, a second MM strategy, and a reputation registry. Buildable as the Should tier once the demo slice works; the core product is identical, so nothing is wasted if we stop at the pick.

## Gate decision (2026-11-28)
Approved: #1 with defaults. (1) add an oracle-divergence taker/arb module so it trades on signals, not only LPs; (2) demo runs both client and MM, labelled honestly, plus a public re-runnable depth-check script; (3) $20-50 mainnet capital approved; (4) if HSP access is not live by 12-01, submit Track 1 with the HSP path code-complete and switch on when access lands; (5) bolder open-market version = Should tier.

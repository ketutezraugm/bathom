# RECON: HSK Chain Horizon Hackathon (Seoul)

Snapshot: 2026-11-28. Raw research lives in `docs/research/raw/`.

## 1. Rules digest

| Item | Rule | Source |
|---|---|---|
| Window | 2026-11-20 to 2026-12-05 | page |
| Deadline | **2026-12-03 13:00 KST (11:00 WIB)**. Registration and submission close together; system auto-closes | page, Q11 |
| Demo selection | Announced 2026-12-04; limited slots; in-person Seoul pitchers get priority; online allowed for non-Korea teams, must attend the assigned time | page |
| Demo Day | 2026-12-05, live pitch + Q&A. Winners 2026-12-06 | page |
| Eligibility | Anyone, any country, solo or team, no team cap, multiple projects per team allowed | Q1-3, Q26 |
| Originality | "Original and built or rebuilt during the hackathon" (from 2026-11-20) | requirements |
| Required tech | Build on HSK Chain. Payment track must use HSP | requirements |
| Bonus | "Officially recommended products and frameworks earn bonus points" (list: see sponsor-tech) | requirements |
| Submission | Git repo + demo video + basic project info. No deck required | Q31 |
| Mainnet | Not needed to submit (testnet OK, Q18). **Needed** for demo selection ("must deploy smart contracts to HSK Chain Mainnet") and to claim a prize | requirements, prizes |
| HSP network | HSP payments run on the QA testnet; our contracts can run on HSK mainnet (chain 177). This split is accepted for judging | Q25, Q30 |
| Track 1 scoring | Profitability is not a criterion; functionality and risk design are | Q28 |
| Trading volume | No minimum | Q27 |
| Both tracks | One project may enter both tracks | Q26 |

### Disqualification / loss risks
1. **Missing the deadline.** 13:00 KST is 11:00 WIB, a morning cutoff. Submit a full draft by 2026-12-02.
2. **No mainnet contract** means no demo slot and no prize. Budget real HSK for mainnet gas early.
3. **HSP QA IP allowlisting** is manual and slow (Q19 shows email backlogs). If it isn't done, the payment track can't be demoed. Request it today.
4. **HSP is mandatory for Track 2.** A payment flow that bypasses HSP doesn't qualify.
5. Pre-existing code: everything must be written from 2026-11-20 on. Keep an honest, steady commit history.
6. Online demo: missing the assigned slot loses it. Note KST vs WIB (2 h difference).

## 2. Judging rubric (self-grading)

Official dimensions (Q12), weights unpublished; equal weights assumed. Q13/Q6 add what HashKey values.

| Criterion | What earns full marks | Weight (assumed) |
|---|---|---|
| Content completeness | Every track requirement visibly met end to end; repo, video, docs, roadmap all present | 25% |
| Logical clarity | One-sentence problem, obvious flow, the pitch and the demo tell the same story | 25% |
| Technical rationality | Sound architecture, real on-chain execution, risk controls that actually bind, honest about limits | 25% |
| Practical implementability | Deployed on HSK mainnet, works today, a credible path to real users on HashKey's stack | 25% |
| Bonus | Uses officially recommended products/frameworks | + |
| Soft (Q13) | Roadmap, website, social accounts showing progress | tie-breaker |

## 3. Prize map

| Prize | Requires | Difficulty | Stackable |
|---|---|---|---|
| Track 1: AI Agent Trading, 3k / 2k / 1k USDT | Autonomous agent on a HSK DEX (HSKSwap): monitor, analyse on-chain data, signals, execute; arbitrage/spread detection; strict risk + stop-loss; conversational UI for positions, PnL and parameters (size, frequency, risk, assets) | High breadth; the spec is long, so completeness separates entries | Yes, with Track 2 (Q26) |
| Track 2: Agent Payments & A2A, 3k / 2k / 1k USDT | Payment Agent reads a receiving agent's terms, creates a Payment Mandate, wallet signature, HSP Gateway executes on-chain | Medium code, high ops friction (allowlist, wallet, approvals) | Yes |

No grand prize: the "grand prize" for us is 1st in both tracks (6,000 USDT), plus incubation and HashKey Capital access.

## 4. Judges and sponsors (raw/judges-sponsors.md)

Judges are **not named** anywhere (DoraHacks panel section is a placeholder; Luma lists none). Likely panel: HSK Chain eng/BD, HSP / HashKey On-Chain product, HashKey Capital investor, Pentabase (Korean organiser), 1-2 partners.

| Who | Cares about | Implication |
|---|---|---|
| HSK Chain | Compliance-friendly institutional L2; stablecoins, RWA; Base collaboration (2026-11-18) | Institutional framing beats degen framing |
| HSP / HashKey On-Chain | AP2 core contributor, x402 v2, "auditable, AML-native" settlement, machine economy, ERC-8004 "explorer" | Deep HSP use (all 8 MCP tools, mandates) is the floor for Track 2; ERC-8004 is a stated interest |
| HashKey Capital | Agents with "human oversight, clear boundaries of autonomy, data under control" (AMBR, 2026-11-04) | Bounded autonomy is the house philosophy, so the pitch should use that language |
| HashKey Group | Shift to RWA/tokenised assets, "digital financial infrastructure" | Infra > app; RWA angle scores |
| Organisers (Q13/Q17) | Roadmap, website, socials showing progress | Ship a site + X account + roadmap; cheap points |

Pet peeves (inferred): profit claims on thin liquidity, token integrations, missing mainnet.

## 5. Past winners (raw/past-winners.md)

Four prior HashKey editions (Horizon Mar 2026, Japan Jul 2026, India Nov 2026). Solo builders took 4 of 6 India places.

**The winning bar** (India, same tracks, same MCP, 2 weeks ago):
- **Nalvis-HSK** (Trading 1st): owner-signed mandate vault on mainnet (limits, drawdown, interval, policy hash); LLM proposes, deterministic checks + contract enforce; hash-chained on-chain receipts; an independent verifier passing 18 checks against mainnet; Ledger kill switch; always-on keeper; a public read-only live agent feed; a real 1 USDT to WHSK mainnet buy the judge can click; an "honest scope" section.
- **All Agent ID** (Payments 1st): on-chain agent identity + owner rules checked before every HSP payment; all 8 MCP tools end to end with 3 real payments; over-limit payment pauses for owner; unverified payee refused before money moves.
- **Avow** (Trading 2nd, solo): every trade posts a forecast in the same tx, graded on-chain by Brier score; size grows with calibration; own ERC-8004 registries; 63 tests incl. fork tests on real HSKSwap pools. Memorable line: "Gemini said 74% and was right 20%."

To beat: 5+ verified mainnet txs, a live public feed, a contract-enforced limit the AI can't exceed, a kill switch, a refusal moment on video, tests, honest scope. **Mandate vaults, policy limits, on-chain receipts and identity + spend-limit wallets are now table stakes.**

**Tired ideas:** chat-to-trade bots; spread/mean-reversion/stop-loss bots on thin pools; pay-per-API x402 routers / MCP monetisation; invoice/payroll/freelance escrow agents; travel agent with AP2 consent + mocked fulfilment; identity + spend-limit wallets; mandate vaults.

Other signal: Japan DeFi 1st was a merchant-side **agentic commerce gateway** normalising x402/ACP/AP2/MPP with KYT/AML + zkTLS mandate proofs (compliance moat). Horizon PayFi: payment infra with business logic beat "natural-language pay agent".

## 6. Sponsor tech (raw/sponsor-tech.md, raw/hskswap.md)

- **Chain:** OP Stack, mainnet 177 (`https://mainnet.hsk.xyz`, hsk.blockscout.com), testnet 133 (`https://testnet.hsk.xyz`), 2 s blocks (measured), Flashblocks 200 ms on testnet, EAS predeployed at `0x4200...0021`. Faucet 1 HSK/day/address.
- **Mainnet tokens:** WHSK `0xB210D212...1Cf1`, USDC `0x054ed458...8D0a` (EIP-3009), USDT `0xf1b50ed6...9029` (Permit2), WETH, WBTC.
- **HSKSwap:** Uniswap V3 fork (SwapRouter02, QuoterV2), app.hskswap.com; mainnet Factory `0x972cA9D1...c742`, QuoterV2 `0x603f7046...bFDD`, SwapRouter02 `0x2c16f75b...D8F3`, WHSK/USDT pool `0x4ff51576...05dC` (all verified live via RPC; raw/hskswap.md). **Liquidity is near zero:** whole-chain DEX TVL about $1.2k; largest WHSK pool about $1.5k. Real arbitrage/PnL is impossible to show; Q28 makes that acceptable. Other DEXes: HyperIndex, WoofSwap, DODO (all tiny), so cross-DEX spread detection is *possible* in structure.
- **Oracles:** APRO push feeds on mainnet (BTC, HSK, USDT, USDC /USD, `latestRoundData`), Supra pull, Chainlink Data Streams verifier + **CCIP** (router `0xf2Fd62c0...7f1d`, lanes to Arbitrum/Base/BNB/Ethereum/OP). No Pyth/RedStone.
- **HSP:** merchant gateway; Cart Mandate (merchant-signed) + Payment Mandate (payer EIP-712), aligned with AP2 VDCs, x402 v2, EIP-3009 (USDC) / Permit2 (USDT). REST needs manual merchant onboarding (HMAC + ES256K JWT); the **MCP server** (8 tools) avoids that but needs IP allowlisting. Webhooks on included/safe/finalized/failed. **No A2A API**: agent-to-agent must be built on top. QA tokens: Sepolia USDC `0x1c7D...7238` or HSK testnet USDC `0x8FE3...53c6`.
- **Indexers:** Goldsky supports chain 177; Blockscout GraphQL free.
- **"Recommended products" (bonus):** no published list. Best inference: HSP, HSKSwap, APRO/Supra/Chainlink, CCIP, EAS, OKX Agentic Wallet, NexaID/HIP/CaaS. **Ask in Telegram.**

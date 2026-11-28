# Past winners: HSK Chain Horizon + comparable agent hackathons (researched 2026-11-28)

All data from DoraHacks pages via Firecrawl. Video lengths, team sizes beyond the "Members" count, and judge quotes were NOT visible (YouTube not opened); "unknown" means unverified.

## 1. India / Mumbai edition (Oct 23 - Nov 4 2026; 198 hackers, 83 builds, 10k USDT; 2.5k/1.5k/1k per track)
Source: https://dorahacks.io/hackathon/hskchainindia/winner and /report. Judged at Demo Day by partners/providers.

### Track: AI Agent Trading (HSKSwap)
1. **Nalvis-HSK** (1st, 2 members) https://dorahacks.io/buidl/50858
   - Ledger-owned vault on HSK mainnet; owner signs a mandate (agent, expiry, policy hash, trade/daily limits, slippage, drawdown, min interval). LLM Strategist + Fitter propose; deterministic checks + contract enforce. LLM never signs or builds calldata.
   - Hard part: EdgewiseVault + ProofTradeRouter verified on mainnet (Sourcify), hash-chained on-chain receipts, independent verifier passing 18 checks vs mainnet, Ledger WebHID, 15-min Ledger-authorized trade session, always-on keeper on OCI.
   - Memorable moment: judge opens "View mainnet agent", sees live WAIT decisions, then a real 1 USDT -> 11.39 WHSK mainnet BUY on Blockscout. Owner can pause/revoke from hardware.
   - Packaging: YouTube video, live Vercel app with public read-only agent feed, mainnet + testnet addresses, tx links, "Honest scope" section (no claimed edge, unaudited, blind-signing caveat). Did NOT integrate HSP.
2. **Avow** (2nd, solo) https://dorahacks.io/buidl/50650
   - Each trade must "swear a note" (price target, void level, stated odds) in the same tx as the swap; graded on-chain by Brier score; trade size grows only as calibrated record earns it. Ships its own ERC-8004 identity+reputation registries (none existed on HSK). League of 3 agents (Gemini + 2 rule baselines).
   - Hard part: 7+ mainnet contracts, 63 tests incl. fork tests vs real HSKSwap pools, invariant suite, independent review with fixed findings, permissionless settlement via HSKSwap 5-min TWAP.
   - Memorable: graded its OWN AI first: Gemini said 74% and was right 20%. "Only a graded record shows that."
   - Packaging: video, avow.world, business page, SECURITY.md, CALIBRATION.md.
3. **Waypoint** (3rd, solo) https://dorahacks.io/buidl/50887
   - Spread/mean-reversion bot on HSKSwap (SwapRouter02), chat-configured limits, paper mode, hard-coded risk framework, stop-loss never waits on model. Honest market sizing (3 pools with liquidity). Video + live demo URL. Mostly mainnet simulation + paper mode; only a no-funds log contract. This is the "chatbot that trades" archetype and still placed 3rd.

### Track: Agent Payments & A2A Settlement (HSP)
1. **All Agent ID** (1st, solo) https://dorahacks.io/build/50690
   - On-chain agent identity (handle, KYC tier, owner) + owner rules (per-payment/daily cap, min counterparty tier, owner approval above limit) checked on-chain BEFORE every HSP payment; settlement ledger on mainnet contract 0x9021...cc71.
   - Hard part: used all 8 HSP Agentic Payment MCP tools end to end (create_order, prepare_payment, finalize, submit, query_payment to payment-safe), EIP-712/EIP-3009 signed by each agent's own wallet, A2A JSON-RPC message/send, MCP server for owners, receiver re-verifies before delivering.
   - Memorable: 3 real HSP payments with tx hashes; 20 USDC over-limit payment stops and asks owner; unverified agent "ghost.design" refused before money moves.
   - Packaging: video, GitHub, one-command local full stack with "Run the demo" button. Caveat: HSP gateway transfers shown on Base Sepolia; identity/ledger on HSK mainnet.
2. **PawProof** (2nd, 2 members) https://dorahacks.io/build/50693
   - Conditional rescue-pledge escrow; AI planner splits donor budget but cannot supply addresses; HSP payment -> creditDeposit -> shelter-signed release or refund after deadline. Grant limits enforced in contract.
   - Evidence: mainnet escrow deployed; full HSP flow on Sepolia QA with flow_id and tx hashes; no video listed, website trypawproof.com.
3. **InvoiceGuard** (3rd) https://dorahacks.io/build/50874 - invoice fraud agent (wallet swap, amount change, duplicates, prompt injection), settles validated invoices with audit trail. Details not scraped.

Pattern: both 1sts are TRUST/CONTROL layers on mainnet, not "agent does X". Both 1sts were built on the safety premise "agent has bounded authority, contract enforces, owner can revoke". Solo builders took 4 of 6 places listed (Members counts: 2,1,1,1,2,?).

## 2. Earlier HashKey hackathons
**HashKey Chain Horizon (Mar 10 - Apr 23 2026; 468 hackers, 166 builds, 40k USDT; DeFi/PayFi/AI/ZKID)** https://dorahacks.io/hackathon/2045/report
- PayFi: FlowLink (B2B invoicing + payment links + AI payment agents) 42916; hashpay (HSP payroll, yield escrow, EAS) 42103; HSP Payment Agent (natural-language pay + RWA invest) 42925.
- AI: Clustly (AI freelance workflow with verification + payment) 43025; Noah Comic; Sentinel Treasury (AI treasury copilot, human approval) 42868.
- DeFi: CoverFi (credit default swaps for RWAs) 42904; OutcomeX; AssetFlow. ZKID: FairDrop, ZKGate, HSK-PASSPORT.
- Note: a "natural-language pay agent" placed only 3rd in PayFi; payment infra with business logic (payroll, invoicing) won.

**Japan edition (Jun 18 - Jul 14 2026; 281 hackers, 83 builds, 12k USDT)** https://dorahacks.io/hackathon/hskchainjapan/winner
- AI: 1st Helm (perps for any real-world belief) 46727; 2nd Maneki AI (configurable leveraged AI trading agents, "explain, parallelize") 46960; 3rd MiuroAI (AI music economy).
- DeFi: 1st **AllScale Agentic Commerce Gateway** 46943 (normalizes x402/ACP/AP2/MPP into one merchant checkout; KYT/AML gate + Primus zkTLS mandate-proof gate; on-chain spending limit; HSK testnet 133; solo; existing compliance stack as moat); 2nd **Astrail** 46735 (Instagram reels -> itinerary -> AP2-style consent mandate -> HSP + x402 testnet USDC payment with proof; hotel fulfilment mocked; 2 members); 3rd Dow Protocol (e-commerce financing).
- Takeaway: HSP + x402 + AP2 mandate UX already placed 2nd; merchant-side compliance won 1st.

## 3. Comparable hackathons
**SF Agentic Commerce x402 (Feb 2026, SKALE/Coinbase/Google/Virtuals; 86 builds, 50k)** https://dorahacks.io/hackathon/x402/winner
- Overall 1st World of Geneva (AIMMORPG, agents level up and earn; also won SKALE encrypted-agents) 39336; 2nd Moltbet (agent prediction markets, zero-gas staking, on-chain reputation; also 1st Virtuals Trading/DeFi track) 39402.
- CDP tool-usage 1st SuperPage (agent commerce infra) 39379, 2nd Pincer. Google AP2 1st **RequestTap** (open-source x402 router: turn any API into pay-per-request) 39363; 2nd Civiclens.
- Trading track 2nd: Legasi (credit lines for agents). Note: AP2 track was won by an x402 pay-per-request router, i.e. the exact "pay-per-API-call" idea.
- Track brief for Overall: "agents that reliably complete real workflows with payments/settlement."

**Coinbase CDP Agents in Action (Jun-Jul 2025)** https://www.coinbase.com/developer-platform/discover/launches/agents-in-action-winners
- Best use x402 + CDP Wallet: 1 Cash Drive, 2 Snack Money API, 3 Infinite Bazaar. Best x402: MCPay.fun (MCP + x402 payments), 1Shot API, M2m. Akash/overall: Neuralabs, AgentVault, PayPerUse. Heavy on pay-per-use marketplaces, MCP monetization, payroll.

Not covered (gaps): Solana x402 hackathon winners, Algorand x402 challenge, Cronos x402 PayTech, ETHGlobal agentic prizes, BNB/Sei trading tracks. Search hits exist (solana.com/x402/hackathon, algorand.co/blog/the-global-x402-challenge-winners-are-here, hackernoon Cronos article) but I did not open them.

## (a) The winning bar
**Nalvis-HSK** for trading; **All Agent ID** for payments. Concretely: mainnet contracts verified on Blockscout, a REAL tx the judge can click (not testnet, not paper), a public read-only live agent feed they can open in 10 seconds, a hard on-chain limit the AI cannot exceed, an owner kill-switch, a deterministic gate between LLM and signing, an honest-scope section, and an adversarial moment (refused unverified payee / over-limit asks owner / AI graded as overconfident). Avow adds the standard: independent review + fork tests + own-AI calibration result. A bar-clearing entry has 5+ verified mainnet txs, tests, and a video showing refusal, not just success.

## (b) Tired ideas (placed, but judges have seen them in every edition)
- Chatbot that trades / "tell the agent your view in plain language" (Waypoint 3rd, Maneki AI 2nd, Sentinel Treasury, HSP Payment Agent 3rd). Only survives with a differentiator.
- Spread/mean-reversion/stop-loss bot on a thin venue (Waypoint). HSKSwap has 3 liquid pools, so any edge claim reads weak.
- Pay-per-API-call / x402 router / MCP monetization (RequestTap, MCPay, PayPerUse, Snack Money).
- AI invoice/freelance/payroll agent with escrow (InvoiceGuard, Clustly, FlowLink, hashpay).
- Agent identity + spending-limit wallet is now the 1st-place pattern in India: copying All Agent ID verbatim is stale; Nalvis-style mandate vaults also taken.
- Travel/booking agent with AP2-style consent then mock fulfilment (Astrail).
- Mandate/policy-enforced vaults and on-chain receipts are now table stakes, not differentiators.

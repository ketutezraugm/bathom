# COMPETITORS

Snapshot: **2026-11-28** (re-scan in Phase 11). Detail: `raw/competitor-list.md` (92 repos, 45-65 gallery builds), `raw/competitor-profiles.md` (top 8).

## Sources checked
GitHub repos created since 2026-11-01 mentioning HashKey / HSK Chain / HSKSwap / HSP / hskchainseoul; code search for the HSP MCP URL and `hsp-agentic-payment`; the DoraHacks BUIDL gallery (individual BUIDL pages not reachable). Discord/X not scanned.

## Profiles (top 8)

| Project | Track | Idea | Chain proof | HSP | Strength | Weakness |
|---|---|---|---|---|---|---|
| Flow (AceVikings/horizon-hack-flow) | 1 | 16-tool MCP trading env around any LLM; PolicyVault can trade, never withdraw | Testnet vaults, verified source | Optional | 148 contract tests, fork + rogue-key tests, judge guide. Best engineering | No mainnet; sprawl; Mumbai-era (created 10-24) |
| Krono / AEGIS | 1 | Monitor-signal-risk-execute loop, commit-reveal DecisionLog | Testnet, 2 decisions | No | 500 tests, verifiable decisions | Local-only, paper, pre-opening |
| Kairox | 1 | Spread/mean-reversion vs CEX ref; vault caps; chat copilot proposes clamped settings | None visible | No | Fresh (11-26), live URL, 3-min judge path | The crowded shape |
| ArbGuard | 1 | Two-fee-tier WHSK/USDT arb, per-block FIRE/SKIP records, latching kill switch | Testnet, 5 txs | No | Risk logic, honesty | Off-chain guard, no URL |
| clerk-it | 1 | Tournament of 4 paper "clerks"; only the proven leader trades live | Pool reads only | No | Original "earned promotion" framing | No vault, engine private |
| Sealed | 2 | Non-LLM vault holds sealed budget; Groth16 proof per spend | Testnet | **Local stand-in** | Most original; threat model | ZK hard to demo; HSP mocked; Mumbai-era |
| InvoiceGuard | 2 | Verify supplier invoice (incl. PDF prompt injection) before human-approved HSP pay | **Mainnet ledger verified** | **30 real (Sepolia)** | Clearest story, best demo UX | Placed 3rd in India already; resubmission |
| bountypilot-hsp | 2 | Buyer agent runs acceptance tests on delivered work before paying | None | Exact MCP sequence vs **mock** | Most faithful HSP orchestration | No chain, no UI |

Also notable (Track 2, in-window): hsp-a2a-firewall (spend firewall around HSP MCP), chessxu-ai/proofpay (AI-to-AI services, verified delivery), mandaterail-hsp (EIP-712 + x402 gatekeeper + vault).

## Competitive map

**Track 1: about 48 repos, strong at the top.**
- Crowded: LLM/chat copilot + guardrail vault + spread/mean-reversion on WHSK/USDT; CEX-vs-HSKSwap "arbitrage"; "the agent can't override its limits" is everyone's headline.
- White space: execution quality / depth-aware sizing; routing across fee tiers and DEXes; third-party-verifiable decision audit; **a real mainnet vault with real small trades** (none verified).

**Track 2: about 40 repos, weaker field.**
- Crowded: escrow + EIP-712 mandate + delivery gate; spend caps / session keys; "verify before pay".
- White space: **real HSP MCP end to end** (nearly all mock it); x402 pay-per-request with mandates; recurring/subscription mandates, multi-party splits, refunds/disputes, reconciliation of agent spend.

## Implications
1. **Avoid** a vault-plus-chat trading copilot or a mandate escrow as the headline. Both are in 20+ repos and were India's 1st-place shapes. They are now the floor, so we need them as components, not as the idea.
2. **Clearly better is cheap in two places:** a real mainnet trade record, and live HSP payments (everyone else is blocked on the allowlist). Getting the allowlist early is a competitive moat, not a chore.
3. **Track 2 is under-contested**; Track 1 is deeper. A single project that needs both, and does each for real, stacks prizes where most entries tick one box.
4. **"Polished" here** = hosted URL + 2-3 min video + a no-wallet 30-second try path; a README track-requirement table; a "real vs simulated" table; verified contracts with a tx link per safety claim; tests; hash-committed decision logs; on-chain limits.
5. **Eligibility of rivals:** at least 5 of the top 8 were created 10-24 to 11-02 and say "Mumbai/India". The rules allow "built or rebuilt during the hackathon", so assume they compete; their polish is the bar.

# Organisers, sponsors, likely judges: HSK Chain Horizon Hackathon, Seoul (researched 2026-11-28)

## 1. Verified facts
- Host: HSK Chain; organised by Pentabase (@pentabase_dlt) (https://x.com/HSKChain/status/2123597195786043617). Luma hosts: Pentabase, HashKey On-Chain, Flora HSK (https://luma.com/oq14bltn). Luma says "Organizer: HSK Chain".
- Dates: build Nov 20 - Dec 3 (submission closes Dec 3 13:00 KST); pitch schedule announced Dec 4; Demo Day Dec 5 Seoul (12:00 opening with HSK Chain, sponsor and partner remarks; 14:00-17:00 pitches plus Q&A with judging panel; 17:00-18:30 judging); winners Dec 6. Prize 12,000 USDT (6,000 per track; 3k/2k/1k). (https://dorahacks.io/hackathon/hskchainseoul/detail)
- Tracks: (1) AI Agent Trading on HSKSwap; (2) Agent Payments & A2A Settlement on HSP (Payment Mandate -> wallet signature -> Gateway verifies/executes).
- Judges: NOT named anywhere. DoraHacks "Evaluation and Judging Panel" section is a one-line placeholder; Luma lists no speakers; the X announcement and AMA post name no judges. Only Luma attendees seen: "Albert Heekwan Kim", "김병현" (guests, not judges).
- Named contacts (support, not confirmed judges): "Frances" (@w3frances / @0x_Frances, hosted the Nov 27 AMA Space on AI agents and AI payments; https://x.com/HSKChain/status/2125805821657489541); @ohalex (docs); dingyunpeng@hashkey.com (technical).
- Resources: 65 builds, 217 hackers at last scrape; almost all builds are risk-guardrail trading agents or mandate-based A2A payments, so differentiation matters.

## 2. Organisations
**HSK Chain** (https://hskchain.net, https://hashfans.io/dev-onepager). Compliance-friendly institutional L2/EVM chain under HashKey (3887.HK); mainnet chainId 177, testnet 133. Pitches stablecoins, RWA, institutional DeFi, built-in compliance tools. Nov 18, 2026: collaboration with Base (HashKey On-Chain adopts Base as core network; HSK Chain stays independent) (https://www.prnewswire.com/news-releases/hsk-chain-and-base-collaborate-to-connect-asias-premier-onchain-asset-with-global-liquidity-302943441.html). Partners incl. Morpho, Canton, EAG.

**HashKey Group** (CEO Dr. Xiao Feng). 1H26: revenue HK$342.5m, institutional 82% of volume, RWA TVL HK$2.68bn (+168%). Strategy quote: trading platform -> digital asset financial marketplace; single market -> Asian network; crypto-native -> RWA/tokenised; "next generation digital financial infrastructure" (https://group.hashkey.com/en/hashkey-announces-2026-interim-results/). Compliance-first positioning (https://english.ckgsb.edu.cn/knowledge/professor_analysis/crypto-is-entering-its-compliance-era-how-is-hashkey-preparing/). Same article: stablecoin and agent payments are "earlier-stage"; HashKey participates in Google-led AP2 (Agent Payments Protocol), researching wallets, DIDs, settlement for agents.

**HashKey Capital** (CEO Deng Chao). 400+ portfolio companies. Nov 4, 2026 AMBR partnership; stated principles for agents: human oversight, clear boundaries of autonomy, data under control. Deng Chao: moving from informational AI to task-oriented agents in 24/7 markets (https://group.hashkey.com/en/hashkey-capital-joins-ambr-in-accelerating-ai-agent-integration-across-financial-services/). Hackathon winners get "funding support and investment opportunities from HashKey Capital".

**HSP / HashKey On-Chain** (Rachel Qiu, COO HashKey On-Chain; BG and BD head). HSP = Master Account (merchant fund pooling) + Settlement Protocol (authorisation verification standard, native on-chain AML, auditable). 2,000+ merchants; ONERWAY partnership Sept 2026 (fiat off-ramp, licensed rails). Explicitly positions agent payments for "machine economy"; Olea trade-receivables tokenisation Nov 18 (https://www.prnewswire.com/news-releases/hashkey-settlement-platform-hsp-and-onerway-announce-strategic-partnership-to-shape-the-future-of-on-chain-payments-and-support-cross-border-commerce-development-302868883.html). Tech spec: x402 v2, EIP-3009 or Permit2, EIP-712 mandates, MCP server `hsp-agentic-payment` with 8 tools (https://dorahacks.io/hackathon/hskchainseoul/agentic-payment-guide).

**HashFans** (https://hashfans.io): official developer community, HSP manual, dev one-pager; Q&A routes support here.

**Pentabase** (https://pentabase.io): Korean Web3/DLT consultancy and ecosystem builder; runs organisation, Korean community, likely the Korean-side judges and local-partner voices. No named people found.

**Flora HSK**: Luma co-host; no public profile found.

## 3. Likely panel (inference, unconfirmed)
HSK Chain engineers/BD (Frances plausibly); HSP/HashKey On-Chain product or BD (Rachel Qiu-type); HashKey Capital investment rep; Pentabase Korean partner; 1-2 sponsor/ecosystem partners (audit, VC, exchange; Demo Day has "sponsor and partner remarks", sponsors unnamed). Seoul in-person pitchers get selection priority.

## 4. What they have said they reward
- Q12 criteria: content completeness, logical clarity, technical rationality, practical implementability.
- Q28: profit is NOT a criterion for Track 1; "primary focus will be on functionality" (risk controls and design).
- Q6/Q13: simple core functionality is fine; value steady iteration. Q13 implies "success" = visible momentum: complete development roadmap, official website, active social accounts, so progress is public. Q17 repeats: website and socials prepared in advance to get marketing support and RWA client introductions.
- Bonus points: "officially recommended products and frameworks" (rules text; list not defined on page). Observable list: HSP API/MCP (mandatory for payments), HSKSwap, HSK Chain token contracts, Chainlink CCIP router, OKX Onchain OS Agentic Wallet (guide example), x402, EIP-3009/Permit2, MCP clients (Claude Code, Cursor, Codex, Grok), HashKey CaaS, HIP, NexaID listed as institutional solutions.
- Mainnet: demo-selected teams must deploy contracts to HSK mainnet (177); HSP payments may run on QA (Q25, Q30); winners need mainnet to claim. Q18 says optional for submission.
- Submission: Git repo, demo video, basic info; no pitch deck required (Q31). Multi-track and 2 projects allowed (Q26).
- Brand fit: compliance, auditability, human oversight and bounded autonomy (HashKey Capital/AMBR line), HSP's "auditable, AML-native" framing.

## 5. Gaps
Judge names and sponsors list not published; no Medium/blog post specific to Seoul found; Korea-market, HSK token utility, or pet peeves not stated by organisers. Recheck Luma, @HSKChain and Telegram after Dec 4 pitch-schedule announcement.

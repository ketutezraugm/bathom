# HANDOFF

Resume: `Read docs/HANDOFF.md, then run Stage <N> of docs/PLAYBOOK.md`

## Key facts
- Hackathon: HSK Chain Horizon Hackathon (Seoul edition), https://dorahacks.io/hackathon/hskchainseoul
- Deadline: **2026-12-03 13:00 KST = 11:00 WIB = 04:00 UTC**. Hard close, no late entries.
- Demo selection announced 2026-12-04; Demo Day 2026-12-05 (Seoul, online allowed); winners 2026-12-06.
- MODE: SOLO
- Tracks: (1) AI Agent Trading, (2) Agent Payments & A2A Settlement (HSP). One project may enter both (Q26).
- Chosen idea (Phase 2 gate, 2026-11-28): liquidity-for-hire AI market maker on HSKSwap + client payment agent that meters delivered depth on-chain and pays via HSP (docs/IDEAS.md #1). Includes oracle-divergence arb module. Bolder open-market version = Should tier. Fallback if HSP access late by 12-01: submit Track 1 with HSP code ready.
- Core-flow freeze: _TBD (Phase 4)_ · Feature freeze: _TBD (Phase 4)_

## Current state
- Stage 2: Phase 2 approved (2026-11-28). Phase 3 (name, context profile) in progress.

## Done
- git init; PLAYBOOK, DESIGN-PLAYBOOK, VIDEO-PLAYBOOK copied into `docs/`
- `.claude/settings.json` with attribution off
- ASSUMPTIONS.md started; memory entry added

## Next steps
1. Phase 1 gate: user answers gate questions
2. Stage 2 (Phases 2-3): brainstorm 20+ ideas, pick, name

## Open questions / human-only actions (start early, they have lead time)
- HSP QA allowlist: Frances maintains a read-only sheet (Team Name, Contact Email, Public Egress IP, Connection Environment=QA, Remark) filled from DMs: https://docs.google.com/spreadsheets/d/1p840RUhD3vc-0xaSSWxJogW9-nzxWxxHBFCF2qvg6Ls . User DM'd @w3frances; follow-up with those fields pending. Home IP <home IP> (likely dynamic; add server static egress IP later). Blocks all HSP MCP calls (403 until listed). Team name = HSP merchant_name, must be chosen and kept identical.
- Test tokens (official): USDC via Circle faucet (Ethereum Sepolia), HSK via faucet.hsk.xyz. Group language English/Korean, incl. Demo Day.
- Still unanswered: two BUIDLs per project for both tracks? recommended-products list? pitch slots per track? HSKSwap on testnet?
- Mainnet capital approved: $20-50 in HSK/USDT from a fresh wallet.
- Install HSP MCP: `claude mcp add --transport http hsp-agentic-payment https://mcp-qa.hashkeymerchant.com/ --scope user`
- Install OKX Onchain OS wallet skills: `npx -y @okxweb3/onchainos-installer install`
- Authorize context7 and render MCP (`/mcp` in an interactive session)
- Optional: Foundry for contracts (`forge` missing); Hardhat via npm works without it

## Usage notes
- _(fill from /usage at each stage end)_

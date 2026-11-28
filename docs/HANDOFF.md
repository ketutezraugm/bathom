# HANDOFF

Resume: `Read docs/HANDOFF.md, then run Stage <N> of docs/PLAYBOOK.md`

## Key facts
- Hackathon: HSK Chain Horizon Hackathon (Seoul edition), https://dorahacks.io/hackathon/hskchainseoul
- Deadline: **2026-12-03 13:00 KST = 11:00 WIB = 04:00 UTC**. Hard close, no late entries.
- Demo selection announced 2026-12-04; Demo Day 2026-12-05 (Seoul, online allowed); winners 2026-12-06.
- MODE: SOLO
- Tracks: (1) AI Agent Trading, (2) Agent Payments & A2A Settlement (HSP). One project may enter both (Q26).
- Product / team name: **Bathom** (HSP merchant_name `Bathom`, exact). docs/PRODUCT.md
- Chosen idea (Phase 2 gate, 2026-11-28): liquidity-for-hire AI market maker on HSKSwap + client payment agent that meters delivered depth on-chain and pays via HSP (docs/IDEAS.md #1). Includes oracle-divergence arb module. Bolder open-market version = Should tier. Fallback if HSP access late by 12-01: submit Track 1 with HSP code ready.
- Core-flow freeze: _TBD (Phase 4)_ · Feature freeze: _TBD (Phase 4)_

## Current state
- **Stage 2 done (2026-11-28).** Stage 3 in progress: Phase 4 step 0, spikes a/b/c running as Sonnet subagents in `spikes/{vault-fork,depth-meter,hsp-mcp}/` (each writes RESULT.md). Spikes a-d DONE (docs/research/SPIKES.md). Premise broke: WHSK/USDT is $835k, not $1.5k; all live pools full-range; APRO blocks contract reads. User chose (2026-11-28): WBTC/USDT + idle-liquidity story, $100-200 capital, pool TWAP on chain + ask APRO whitelist. Decisions: docs/plans/DECISIONS-SUMMARY.md. PRD.md + ARCHITECTURE.md drafted and reviewed (fixed: swap rule had no on-chain direction reference; hwm on withdraw; versions filled). Next: Sonnet writing-plans -> docs/plans/IMPLEMENTATION.md, then Phase 4 gate (user reviews PRD + plan), then Phases 5-6.
- HSP QA still 403 from <home IP> (2026-11-28 evening); HSP MCP in Claude Code also needs sign-in. No forge/anvil; spikes use npm (Hardhat/viem).

## Done
- git init; PLAYBOOK, DESIGN-PLAYBOOK, VIDEO-PLAYBOOK copied into `docs/`
- `.claude/settings.json` with attribution off
- ASSUMPTIONS.md started; memory entry added
- Phase 1: docs/research/RECON.md, COMPETITORS.md (+ raw/)
- Phase 2: docs/IDEAS.md (pick #1 + gate decision)
- Phase 3: docs/PRODUCT.md (context profile, name, voice)

## Next steps
1. Phase 4 step 0 spikes (Sonnet subagents, spikes/<name>/): (a) V3 vault on mainnet fork can mint/burn/collect an HSKSwap position via NPM 0xDF0A...cad5 with mandate checks; (b) depth meter: liquidity within +-2% of APRO price per block from pool tick data, and price impact of a $200 sell with vs without a given position; (c) HSP MCP flow end to end (blocked until allowlisted; build against schema, run when listed)
2. Decisions summary -> Sonnet drafts PRD.md + ARCHITECTURE.md; Haiku verifies versions
3. Sonnet runs writing-plans -> docs/plans/IMPLEMENTATION.md; Phase 5 (SOLO focus list), Phase 6 (CLAUDE.md, DECISIONS.md, PROGRESS.md)
Timing: deadline 12-03 11:00 WIB. Aim: planning done 11-29 midday, M1 build starts 11-29.

## Open questions / human-only actions (start early, they have lead time)
- HSP QA allowlist: Frances maintains a read-only sheet (Team Name, Contact Email, Public Egress IP, Connection Environment=QA, Remark) filled from DMs: https://docs.google.com/spreadsheets/d/1p840RUhD3vc-0xaSSWxJogW9-nzxWxxHBFCF2qvg6Ls . User DM'd @w3frances; follow-up with those fields pending (team name `Bathom`). Home IP <home IP> (likely dynamic; add server static egress IP later). Blocks all HSP MCP calls (403 until listed). Team name = HSP merchant_name, must be chosen and kept identical.
- Test tokens (official): USDC via Circle faucet (Ethereum Sepolia), HSK via faucet.hsk.xyz. Group language English/Korean, incl. Demo Day.
- Still unanswered: two BUIDLs per project for both tracks? recommended-products list? pitch slots per track? HSKSwap on testnet?
- Mainnet capital approved: $20-50 in HSK/USDT from a fresh wallet.
- Install HSP MCP: `claude mcp add --transport http hsp-agentic-payment https://mcp-qa.hashkeymerchant.com/ --scope user`
- Install OKX Onchain OS wallet skills: `npx -y @okxweb3/onchainos-installer install`
- Authorize context7 and render MCP (`/mcp` in an interactive session)
- Optional: Foundry for contracts (`forge` missing); Hardhat via npm works without it

## Usage notes
- Stage 1-2 end (2026-11-28): 5h session 58% used (resets 11-29 01:09 WIB); week 26% (resets 12-04 19:59 WIB). Top driver: long sessions without /clear (77% of last 24h). Model mix opus 73% / sonnet 25% / haiku 2%, cache hit 94%. Top MCP: Claude Docs 7%, firecrawl 6%, claude-in-chrome 6% (Docs/chrome mostly other sessions).
- Action: /clear at every stage end; keep subagents on haiku/sonnet; one milestone per build session.

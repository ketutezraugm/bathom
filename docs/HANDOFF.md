# HANDOFF

Resume: `Read docs/HANDOFF.md, then run Stage <N> of docs/PLAYBOOK.md`

## Key facts
- Hackathon: HSK Chain Horizon Hackathon (Seoul edition), https://dorahacks.io/hackathon/hskchainseoul
- Deadline: **2026-12-03 13:00 KST = 11:00 WIB = 04:00 UTC**. Hard close, no late entries.
- Demo selection announced 2026-12-04; Demo Day 2026-12-05 (Seoul, online allowed); winners 2026-12-06.
- MODE: SOLO
- Tracks: (1) AI Agent Trading, (2) Agent Payments & A2A Settlement (HSP). One project may enter both (Q26).
- Chosen idea: _not yet (Phase 2)_
- Core-flow freeze: _TBD (Phase 4)_ · Feature freeze: _TBD (Phase 4)_

## Current state
- Stage 1, Phase 0 done (2026-11-28). Phase 1 (recon) in progress.

## Done
- git init; PLAYBOOK, DESIGN-PLAYBOOK, VIDEO-PLAYBOOK copied into `docs/`
- `.claude/settings.json` with attribution off
- ASSUMPTIONS.md started; memory entry added

## Next steps
1. Done: raw/sponsor-tech.md, raw/competitor-list.md, raw/past-winners.md, raw/judges-sponsors.md. RECON.md sections 1-3 written.
   Running: top-8 competitor profiles (raw/competitor-profiles.md), HSKSwap addresses (raw/hskswap.md)
2. Finish `docs/research/RECON.md` sections 4-6 and write `docs/research/COMPETITORS.md`
3. Phase 1 gate

## Open questions / human-only actions (start early, they have lead time)
- Send your public egress IP to HSP for QA allowlisting (Telegram @w3frances / dingyunpeng@hashkey.com). Blocks all HSP MCP calls.
- Install HSP MCP: `claude mcp add --transport http hsp-agentic-payment https://mcp-qa.hashkeymerchant.com/ --scope user`
- Install OKX Onchain OS wallet skills: `npx -y @okxweb3/onchainos-installer install`
- Authorize context7 and render MCP (`/mcp` in an interactive session)
- Optional: Foundry for contracts (`forge` missing); Hardhat via npm works without it

## Usage notes
- _(fill from /usage at each stage end)_

# HANDOFF

Resume (build): `Read CLAUDE.md and docs/HANDOFF.md (Build section), then continue Phase 13 of docs/PLAYBOOK.md: walk the owner through the HUMAN-CONFIRM queue (T06 deploy, T07 fund, T07b first mint, T18 EAS schemas, T46 Supabase/Render/VPS), then run the T22 M1 smoke gate and the remaining M2b tasks. Subagent briefs start from docs/plans/AGENT-BRIEF.md. First task: the chat-model comparison in the Build section.`

## Key facts
- Hackathon: HSK Chain Horizon Hackathon (Seoul edition), https://dorahacks.io/hackathon/hskchainseoul
- Deadline: **2026-12-03 13:00 KST = 11:00 WIB = 04:00 UTC**. Hard close. Submit by 12-03 08:00 WIB.
- Demo selection 2026-12-04; Demo Day 2026-12-05 (Seoul, online allowed); winners 2026-12-06.
- MODE: SOLO. Tracks: (1) AI Agent Trading, (2) Agent Payments & A2A (HSP). One project enters both.
- Product / team / HSP `merchant_name`: **Bathom** (exact).
- Idea: MM agent on **HSKSwap WBTC/USDT 0.3%** (`0xd9EA2cE468957Ba49cCC38C4758Ed6ecD561449A`) inside a mandate vault + client pay-agent that meters depth per block and pays via HSP; EAS attestations. Story: HSKSwap liquidity is idle (~$1M, ~1% within ±2%). Capital $100-200. See docs/DECISIONS.md.
- **M1 demo slice 11-30 12:00 WIB · Core-flow freeze 11-30 20:00 WIB · Feature freeze 12-02 12:00 WIB.**
- Fallback (approved): if HSP not live by 12-01, submit Track 1 with the HSP path code-complete and mocked.

## Current state
- **Stage 3 done (2026-11-29).** Phases 4-6 complete: spikes (docs/research/SPIKES.md), PRD.md, ARCHITECTURE.md, plans/IMPLEMENTATION.md (52 tasks, ~103 agent-h vs ~87 wall-clock h: needs 2-4 parallel lanes), CLAUDE.md, DECISIONS.md, PROGRESS.md. Phase 4 gate approved 11-29 with defaults.
- **Stage 4 (Phases 7-8) drafted 2026-11-29, at gate:** docs/LAUNCH.md (surfaces, live demo plan, real-users plan), docs/submission/WRITEUP.md, docs/submission/PITCH.md (120 s script + 15 Q&A); code quality bar in CLAUDE.md; plan gained T48 (post-deploy + scheduled smoke), T49 (README), token file + `<Icon>` in T20, exact pins/LICENSE/setup in T01, `demo:reset` in T41. All surface sizes and video/slot limits `unverified`.
- **Stage 5 (Phases 9-12) 2026-11-29:** REDTEAM.md (fixes D13-D16; VPS for pay-agent D17; Supabase Free D18; depth chart T50 D19), WIN.md (all levers adopted D20: T51 outside client, T52 run history, T53 HSP live gate 12-01 12:00, S4 go/no-go 12-01 18:00), ENDGAME.md (timeline, re-scans 11-30 20:00 + 12-01 11:00 WIB, submission checklist, rehearsals, hardening). **Stage 5 done 2026-11-29.** Phase 12: repo created private `ketutezraugm/bathom` (branch `main`, public on 12-02; gh account ketutezraugm, commit author AkuTampanTay). Remaining Phase 12 items run as the first build steps (user choice): T01 scaffold + CI green + hello-world Render deploy with Sentry, /health, uptime check.
- No product code yet. Spike code in `spikes/` is reference to port.
- HSP: user added home IP <home IP> to the public QA sheet on 11-29; waiting for ✅. Then run `spikes/hsp-mcp` (`npx tsx --env-file=.env pay.ts 1 <pay_to>`; needs payer key + test USDC).

## Recent decisions
D3 retarget to WBTC/USDT · D4 capital $100-200, ±1% band · D5 pool TWAP reference, APRO off chain · D6 swap caps without direction rule · D11 HSP sheet: new row per IP (docs/DECISIONS.md).

## Daily focus (SOLO, Phase 5)
- **11-29:** start M1 lanes: T01 scaffold, T02-T04 vault (critical), T08-T10 meter, T13 Supabase. HUMAN: approve T06 deploy + T07 fund (~$200 WBTC/USDT from a fresh wallet; have HSK for gas), check HSP sheet ✅, ask Telegram re APRO contract whitelist.
- **11-30:** T07b first mint, T11-T22 to the M1 smoke gate by 12:00; M2a pay-agent + chat by 20:00 freeze. HUMAN: T18 EAS schemas, confirm the measured impact cut (D4 rule).
- **12-01:** DESIGN-PLAYBOOK pass (separate session); ops live by 12:00 (T44-T47; HUMAN: paid Render + Supabase, add Render egress IPs to HSP sheet). M2b in parallel.
- **12-02:** M2b done by 12:00 feature freeze; HUMAN: T37 deliberate revert, T38 paused hour, T39 arb live. Video + submission draft.
- **12-03:** submit by 08:00 WIB.

## Tracks
### Build
- **11-29 session (Phase 12 + M1/M2a/M2b code):** every task that doesn't need the owner is merged on `main`; 197 unit tests and 34 fork tests green; the web app on Render (free plan, srv-dc5sssk9v7es73bsk7e0, auto-deploys `main`) serves `/`, `/console`, `/client`, `/health` with live pool data. 32 tasks ticked. Merged but unticked, each waiting on a live check: T15 (dev:fork with Supabase), T32 (live eval needs `ANTHROPIC_API_KEY`), T33 (verify a real attested hour after T22), T35 (Pause from the browser, at T38), T51 (outside key, after T06/T18). Decisions D21-D27.
- Security review (Opus, 11-29) fixed: `payments_public` was writable by anon (now select only, RLS test added); pay-agent now checks EIP-712 `from/to/value/chainId/token` before signing (D27); client mandates must be signed by pinned `CLIENT_OWNER_ADDRESS` (new env, D27); in-flight hours count toward the day cap; vault ratio leg shares the swap cooldown and `twapWindow 0` is rejected (D26); chat limit keys on the parsed cookie and reserves tokens; chain-read cache shares in-flight loads. Open (low): `/api/auth/nonce` has no per-IP limit and the sign-in message is not SIWE-format; logout doesn't revoke the 8 h cookie. HSP `balanceOf` check unwired until the QA chain RPC is known from a live `get_chain_config`.
- **Chat model (11-30): owner picked `claude-haiku-5-5` (D29)** over Groq/Gemini/OpenRouter: about 40x cheaper than Opus, no port. `runner.ts` now uses Haiku at effort `low`; live eval 24/25 twice (0 breaches, 0 injection failures) after fixing `get_mandate` units (USD in dollars) and tightening the prompt; T32 ticked. Not committed yet. Docs updated: CLAUDE.md hard rule, ARCHITECTURE tech row, WRITEUP. PRD/IMPLEMENTATION still say Opus (D29 supersedes them).
- **T46 progress (11-30):** Supabase project `bathom` (ref <project ref>, ap-southeast-1, Free) has 0001-0003 applied via `supabase db push`; RLS checked live with the real keys (anon reads only public tables and `payments_public`, can't write). The Supabase MCP connector has no access to this project's org, so use the CLI with `SUPABASE_DB_URL` (session pooler) from `.env`. VPS: DO droplet SGP <VPS IP> (Ubuntu 24.04, 1 GB, IPv6 off), with Docker 29, ufw allowing only SSH, 1 GB swap, `/etc/bathom/pay-agent.env` (600, empty), a read-only deploy key on the repo, `/opt/bathom` cloned, image `bathom-pay-agent` built (2.79 GB, worth slimming later), `pay-agent.service` installed but not enabled. Owner added <VPS IP> to the HSP sheet on 11-30 (waiting for ✅; home IP is dynamic, so it won't be allowlisted). Render (11-30): `bathom-web` (srv-dc5sssk9v7es73bsk7e0) upgraded to Starter by the owner; `/health` ok, db true, all flags false. `bathom-mm-agent` worker (srv-dc6l2uc9v7es73dido0g, Starter, SGP) created via the API (not blueprint-linked, so `render.yaml` edits don't sync), **suspended** because `VAULT_ADDRESS` is required and empty until T06. Env groups `shared-public` / `mm-secrets` / `web-secrets` created from `.env` and linked as in `render.yaml`. After T06: add `VAULT_ADDRESS` to `shared-public`, resume the worker, redeploy both. Still to do: fill the VPS env and start the pay-agent after T06/T18. The home network drops GitHub/Render at times; the droplet works as a SOCKS hop (`ssh -D 1080`).
- **Fork rehearsal of T06-T07b (11-30, fork block 30844533, Hardhat test account as operator):** deploy 2,757,449 gas (≈1.38 HSK at 500 gwei, ≈$0.12); fork-fund 0.0009 WBTC + $80 USDT = $134.41 (pool puts BTC ≈ $60.5k, so an even ~$160 needs ≈0.0013 WBTC + $80); `first-mint.js` DRY then real gave tokenId 38, band 63960..64140 (180 ticks, ±1% around the 30-min TWAP), using all WBTC and $54.39 of the USDT ($26 stays idle by ratio); mm-agent loop ran clean with heartbeats. A cold fork times out the first scripts (each storage slot comes from the public RPC); rerun once it's warm. Rehearsal rows deleted from Supabase. On mainnet the same commands work with `--network hashkey`.
- **Merged 11-30:** T52 `/history` (HSP hash unlinked, it lives on the QA testnet), T49 README draft (placeholders `grep -n "\[after" README.md`), arb log dedupe. T43 waits for demo mode (T41 needs a recorded hour, T40). Competitor rescan: `docs/research/raw/rescan-2026-11-30.md` (115 BUIDLs; closest so far Tickrail = metered HSP for API ticks, not liquidity).
- Next (all need the owner): T06 → T07 → T07b → T18 → Supabase (T46) → T22 smoke gate; then T40 demo hour → T41 → T43 → T48, T49 README, T52; T37-T39, T53 HUMAN-CONFIRM.
- How the lead runs it: worktrees at `../bathom-wt/<ID>` made with `git worktree add -b task/<ID> ../bathom-wt/<ID> main` (the Agent tool's `isolation: worktree` fails on this Windows path); every subagent prompt = docs/plans/AGENT-BRIEF.md + the task section; Sonnet/medium implementers, Opus reviewer; at most 4 lanes; lead reviews each diff, runs `npm run lint && npm run typecheck && npm run test:unit` (and `npm run test:fork` for contracts) before every commit, ticks PROGRESS.md with the merge hash. 5-hour usage limits stop agents mid-task: resume them with SendMessage, their worktree work is kept. The public RPC `mainnet.hsk.xyz` returns 429 under parallel fork tests: rerun later, it's not a code failure.
- Known gaps: Sentry wired but no DSN; uptime ping not created; branch protection needs the repo public (GitHub Free). HSP shapes all `unverified` until the QA allowlist ✅.
- HUMAN-CONFIRM queue: T06 deploy (needs `.env` with `OWNER_ADDRESS`, `OPERATOR_PRIVATE_KEY`; `npm run deploy -w packages/contracts`), T07 fund, T07b first mint (`npx hardhat run scripts/first-mint.js --network hashkey`, `DRY=1` first), T18 schemas (`PAYER_PRIVATE_KEY`, ~300k gas). Pay-agent env also needs `CLIENT_OWNER_ADDRESS` (the client wallet that signs mandates).
### Design
- Not started. Starts at the core-flow freeze with DESIGN-PLAYBOOK. Flag here any core-flow change after the freeze.
### Video
- Not started.

## Open questions / human-only actions
- **Competitor re-scans (approved, not yet created):** cloud scheduled tasks need GitHub connected to the Claude account (`/web-setup` or https://claude.ai/connect-github). Then create two one-time tasks (Sonnet 5.5, Default env, no connectors): `run_once_at` 2026-11-30T13:00:00Z and 2026-12-01T04:00:00Z; prompt per ENDGAME.md "Competitor re-scans", output `docs/research/raw/rescan-<date>.md` on branch `rescan-<date>` + PR.
- Accounts to create: Render, Supabase (Free), Sentry, a ~$5 fixed-IP VPS, Anthropic API key with a spend cap; fund the fresh mainnet wallet ($100-200 WBTC/USDT + HSK gas) and the payer (QA USDC + a little mainnet HSK).
- HSP ✅ on the QA sheet (https://docs.google.com/spreadsheets/d/1p840RUhD3vc-0xaSSWxJogW9-nzxWxxHBFCF2qvg6Ls); new row per new IP. 11-30: .85 is allowlisted but the home IP moved to <home IP> (dynamic), so MCP still returns 403; add .90 or use the fixed-IP VPS (D17).
- Mainnet funds (11-30): $174 USDT sits on an exchange, which can't buy HSK or withdraw to a personal wallet. Route: exchange transfer → buy ~$5 HSK → withdraw HSK + USDT on HashKey Chain to owner 0xF055…69b2. In parallel, ask the hackathon chat for ~20 HSK to the operator so T06 can run. Cutoff 12-01 09:00 WIB, then the owner picks a fallback. HSK ≈ $0.09; mainnet gas 500 gwei, so the deploy costs ≈ $0.30.
- APRO whitelist for a contract caller: ask in Telegram.
- Still unanswered: two BUIDLs per project for both tracks? recommended-products list? pitch slots per track?
- Test tokens: USDC via Circle faucet (Sepolia) or HSK testnet USDC; HSK via faucet.hsk.xyz. Payer EOA needs QA USDC.
- Authorize context7 and render MCP (`/mcp`); HSP MCP connector in Claude Code needs sign-in (agents use the SDK client, so optional).
- Optional: OKX Onchain OS skills (not needed: payer is a plain EOA, unverified until first live run).

## Usage notes
- Stage 1-2 end (11-28): <usage omitted>. Driver: long sessions without /clear. Mix opus 73 / sonnet 25 / haiku 2, cache hit 94%.
- Stage 3 end (11-29): _run /usage and record here_.
- Action: /clear at every stage end; subagents on haiku/sonnet; one milestone per build session.

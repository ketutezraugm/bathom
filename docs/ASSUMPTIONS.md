# ASSUMPTIONS

Tag each item `verified (source)` or `unverified (how to verify)`.

## Rules
- Deadline 2026-12-03 13:00 KST = 11:00 WIB. verified (DoraHacks page, pasted)
- One project may enter both tracks; a team may submit two projects. verified (Q26)
- Mainnet deploy not required to submit, required to be selected for demo and to claim a prize. verified (Q18, "Submission Requirements", prize section)
- HSP payments run on QA testnet; contracts may run on HSK mainnet (chain 177). verified (Q30)
- Track 1 judged on functionality and risk controls, not PnL. verified (Q28)
- Submission = Git repo + demo video + basic info; no deck required. verified (Q31)
- Judging dimensions: completeness, logical clarity, technical rationality, practical implementability. Weights not published. verified (Q12)
- "Officially recommended products and frameworks earn bonus points": which ones exactly. unverified (hashfans.io dev one-pager)
- Code must be built or rebuilt during the hackathon (from 2026-11-20). verified (Submission Requirements)

## Tech
- HSP MCP exposes 8 tools incl. finalize_payment; requires IP allowlist. verified (Agent Payment Guide, pasted) / live check unverified (connect MCP)
- HSKSwap mainnet contracts live: Factory 0x972cA9D1662F5e029cD18327D29026532E84c742, QuoterV2 0x603f70466fDdbE3F238220B9a74FFF419a2BbFDD, SwapRouter02 0x2c16f75b95Cf1390c328aB70e2CEE7f4b80bD8F3. verified (eth_getCode on mainnet.hsk.xyz, 2026-11-28)
- WHSK/USDT pool 0x4ff515761864e7838B0AdB8b5b2B8B7A068905dC has token0=WHSK, token1=USDT. **TVL is about $835k** (5.23M WHSK + 416.7k USDT, one full-range position); only $8.3k within ±2%; $200 sell impact 0.048% ex-fee. verified (balanceOf + spike b, 2026-11-28). The earlier "$1-2k chain-wide" (DefiLlama/GeckoTerminal) is **wrong**: those trackers miss this pool
- HSKSwap NonfungiblePositionManager = 0xDF0A9b833Db0E4CeEa103A4408f3B68e7FC0cad5 (factory() returns HSKSwap factory). verified (eth_call, 2026-11-28)
- WHSK/USDT 0.3% pool active: 50 swaps in about 4 h; pool price 0.0797 USDT matches APRO HSK/USD 0.0799. verified (Blockscout logs + slot0 + APRO latestRoundData, 2026-11-28)
- Mainnet gas about 500 gwei, HSK about $0.08, so a 2M-gas deploy costs about 1 HSK (under $0.10) before L1 data fee. verified (eth_gasPrice, APRO, 2026-11-28)
- HSP QA MCP blocks non-allowlisted IPs (HTTP 403 Cloudflare from our IP). verified (curl, 2026-11-28)
- HSKSwap on testnet 133. unverified (getCode the same addresses on testnet.hsk.xyz)
- "Officially recommended products" list. unverified (ask in Telegram)
- Test USDC mint path for HSP QA. unverified (ask HSP team)
- APRO HSK/USD latestRoundData reverts `No access` for contract callers (SimpleReadAccessController 0xb22daaaadA8a6d55B150874a1E730161cB9846BC); EOAs fine. verified (spike a/b fork + eth_call, 2026-11-28)
- APRO HSK/USD cadence: 0.5% deviation / 24 h heartbeat, 8 decimals. verified (spike a, round history)
- HSK mainnet RPC is archive (5M blocks back); eth_getLogs max 5,000 blocks. verified (spike b)
- HSKSwap NPM ABI identical to Uniswap v3 (mint/decreaseLiquidity/collect/burn/positions). verified (spike a fork tests)
- HSP payer can be a plain EOA (no OKX wallet). unverified (only a prior-edition repo, swiftbotlabs/hsk-meter, reports it; confirm on first live run)
- HSP minimum payment amount. unverified (ask HSP team)

## Video
- Toolchain: Node 24.15, FFmpeg/FFprobe N-124278 (2026-04-30 build), hyperframes CLI 0.10.9 (plugin 0.9.28), Kokoro TTS + MusicGen + whisper-cpp installed; `hyperframes doctor` clean except Docker not running (only needed for `--docker` renders). verified (doctor, 12-02 20:50 WIB)
- HyperFrames telemetry off (`hyperframes telemetry disable`, stored in ~/.hyperframes/config.json). verified (`telemetry status`)
- Claude Design instruction file = heygen-com/hyperframes `docs/guides/claude-design-hyperframes.md` at commit 0ba8941 (2026-11-10), copied to `docs/video/HYPERFRAMES-CLAUDE-DESIGN.md`. verified
- Claude Design → HyperFrames pipeline works. verified (12-02 21:25 WIB: canvas https://claude.ai/artifact/7cGa6TSxYXMfFusrthNAhD wrote `project/hf/`; pulled with Artifact read instead of a ZIP into `video/_smoke/`; lint 0 errors + the known skeleton warning; render 1920x1080/30 fps/120 frames/4.0 s; real Martian Mono wide; `<video>` slot in sync; pins gsap@3.15.0, @hyperframes/*@0.8.206). `check` flags contrast only because the test-pattern clip sits behind the text
- Hosted media services: owner allows them, local first (Kokoro, MusicGen). verified (owner, 12-02)
- VO: owner rejected the three Kokoro voices; ElevenLabs premade "River" (E4) picked blind 12-03. The account's API answered "Free users cannot use library voices via the API" (402) on 12-03 ~03:15 WIB, so the VO was generated on the **Free plan** unless the owner upgraded before 03:20 WIB: Free-plan output is non-commercial and needs "elevenlabs.io" in the published title; paid-plan output is commercial with no attribution (ElevenLabs help, "Can I publish the content I generate"). To clear it: upgrade to Starter+, re-run `node --env-file=.env video/audio/vo.mjs render SAz9YHcvj6GT2YYXdXww`, re-check the s04/s06/s08 word offsets in `video/audio/lines.json`, then `python video/audio/mix.py && python video/edit/drive.py` and re-render. `unverified` (plan tier not readable with the least-privilege key). **Owner decision 12-03 ~04:20 WIB: no upgrade; the published title carries "elevenlabs.io" (`docs/video/UPLOAD.md`).** verified (owner)
- Music: MusicGen-small weights are CC-BY-NC (rejected for a prize entry); music bed and SFX synthesized from scratch (`video/audio/synth.py`). verified (owner picked "Synthesized, ours", 12-03)

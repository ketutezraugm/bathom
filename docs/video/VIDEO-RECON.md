# VIDEO-RECON

Phase V1, 2026-12-02. Raw: `docs/research/raw/video-rules.md`, `docs/research/raw/video-winners.md`.

## 1. Constraints

| Item | Rule | Status |
|---|---|---|
| Required | "Please provide a demo video and a Git link so we can better understand the project." | verified (DoraHacks /detail, Luma) |
| Max length, judge cutoff | Not stated | unverified (ask in Q&A/Telegram); we target 2:10 |
| Resolution, aspect | Not stated | our choice: 1920x1080, 16:9, 30 fps |
| Host, visibility | Not stated; the BUIDL form needs login, its video field is unseen | unverified (owner checks the form); plan: YouTube unlisted |
| Music, AI voice, AI content | Not stated | assume allowed; no AI-generated video or images anyway (playbook ban) |
| Captions, language | Not stated | burned-in English captions (judges are likely Korean/Chinese/English speakers) |
| File size | Not stated | n/a for a hosted link |
| Live vs mocked | Mainnet contracts required for demo selection; HSP on QA testnet is accepted (Q25, Q30) | verified (RECON) |
| Judging | "completeness, technical maturity and innovation" (page); RECON Q12 lists completeness, logical clarity, technical rationality, practical implementability | verified |
| Field size | 151-182 BUIDLs (two snapshots, 12-02) | verified (page count) |
| Timeline | Deadline 12-03 13:00 KST; demo selection 12-04; Demo Day 12-05 | verified |

**Disqualification risks:** none in the video rules themselves. The real risk is a missing or unplayable link: test logged out before submitting. A participant asked on 12-01 whether Demo Day can use a pre-recorded video, and there's no answer yet. Our video should also work as the Demo Day fallback (LAUNCH 2.1).

## 2. What past winners did (8 HashKey winners)

Lengths are exact. Timings are estimates (±20 s) from transcripts, because `yt-dlp` isn't installed and `/reverse-any-video` didn't run.

| Project | Place | Length | Product on screen | Magic moment | Refusal on screen |
|---|---|---|---|---|---|
| Nalvis-HSK | India trading 1st | 3:34 | ~100 s | ~175 s | yes |
| Avow | India trading 2nd | 2:15 | ~15 s | ~25 s | yes, with reasons |
| All Agent ID | India payments 1st | 5:17 | ~110 s | ~150-200 s | yes, 2 scenes + owner approval |
| Waypoint | India trading 3rd | 0:43 | ~5 s | ~15 s | spoken only |
| Helm | Japan AI 1st | 0:46 | ~3 s | ~15 s | no |
| Astrail | Japan DeFi 2nd | 1:26 | ~10 s | ~55 s | mandate gate only |
| AllScale, Maneki | Japan 1st/2nd | 11:32, 3:21 | unmeasured | unmeasured | unmeasured |

**Patterns:**
- The top three each show a refusal or limit moment and narrate it.
- Each ends on checkable mainnet proof (a tx, a verifier result, a registry).
- Named scenarios use concrete numbers.
- Honest scope is said out loud.
- Every video with a transcript has a human-sounding VO, and none opens on a logo slide.
- No winner shows EAS or per-block metering, so both are open ground for us.

**Clichés to avoid:**
- the "every agent can X but none can Y" cold open
- a named cartoon agent
- a tagline repeated, then "Thank you"
- a roadmap tail
- "LLM proposes, checks decide" said but never shown failing
- a dashboard tab tour with no tension
- flat, dense VO
- admitting a mock right where the payment lands
- misspelt auto-captions

Two winners (Nalvis, All Agent ID) front-loaded ~100 s of explanation and still won on depth. That pattern is risky in a field of ~180, so we don't copy it.

## 3. Judge attention model (estimate, `unverified`)

- ~180 BUIDLs. Selection is announced 12-04, so screening happens on 12-03 afternoon and 12-04: about one working day.
- If 3-5 judges split the field, each sees 40-180 entries. At 8 h that's roughly 3-12 min per entry, covering the README, repo, page and video.
- Assume the median judge watches the first **45-60 s** carefully, then scrubs. Some watch none of it and read the README.

What follows for the video:
1. By **0:45** a judge has seen the problem, the product live, the magic moment, and one refusal.
2. By **1:30**, both tracks are visibly met:
   - Track 1: an autonomous agent on HSKSwap, risk limits, a conversational UI.
   - Track 2: terms, mandate, signature and HSP execution.
3. Everything after 1:30 is proof for the judge who keeps watching: verify, honest scope, link.
4. Every claim has a frame a scrubbing judge can land on: on-screen numbers and tx hashes, not VO alone.

## 4. Recommendation

**Length 2:10** (hard cap 2:30). **Structure:** 7 beats. Timecodes get fixed in V2.

| Time | Beat | Shot | Proof on screen |
|---|---|---|---|
| 0:00-0:04 | Hook: the pool is deep but idle. A $200 sell moves WBTC/USDT 0.45%. | H: real echogram of the pool | pool address, number |
| 0:04-0:07 | Logo reveal, the release of the hook | D | |
| 0:07-0:25 | Magic moment: our band appears in the echogram; the same sell with and without Bathom | F/H: `/` hero + slider | measured impact |
| 0:25-0:45 | Agent and mandate: recentre with a reason; the vault refuses a 5% band | F/H: feed + Blockscout revert | tx 0x2834…95ab `BandTooWide` |
| 0:45-1:10 | Payment agent (Track 2): reads terms, meters 1,800 blocks, pays through HSP | F/H: hour report + strip + HSP status | payment-safe tx (Sepolia, labelled QA testnet) |
| 1:10-1:30 | Paused hour: 0 of 1,800 blocks, "Paying 0. No order created." | F/H: hour row | the T38 hour |
| 1:30-1:55 | Verify + chat: `npm run verify` re-runs the hour from EAS and passes; owner asks the console, Claude proposes, the clamp holds | F/H: terminal + console chat | attestation UID |
| 1:55-2:10 | Close: one line, honest scope (HSP on testnet, both agents ours), live URL | D | URL |

**Open issues for V2:**
- **Chat:** `/health` shows `CHAT_ENABLED: false` on production. Track 1 asks for a conversational UI, so the chat beat needs chat on for the capture (owner decision).
- **Impact number:** the "with Bathom" impact is still `[NEED]` in PITCH/WRITEUP. Measure it after the re-mint (T38).

## 5. Gate decisions (owner, 12-02)
- Length 2:10 (cap 2:30) and the 7-beat structure approved.
- Chat beat stays. `CHAT_ENABLED=true` on production for the capture (spend-capped; the owner sets it in the Render dashboard).
- yt-dlp installed (2026.11.23, winget, owner-approved). The measured cut lists of Avow, Nalvis-HSK and All Agent ID are appended to `raw/video-winners.md`.
- The hackathon submit step only offers "Select Build and Track", so the video link goes on the BUIDL itself (its links/description), not in a separate form field. Host: YouTube unlisted (`unverified` that judges can open unlisted links; test logged out).

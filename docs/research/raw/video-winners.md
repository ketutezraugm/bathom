# Winning demo videos from HashKey hackathons (researched 2026-12-02)

## Method and limits (read first)
- Sources: DoraHacks BUIDL pages (video links), YouTube page metadata and auto-transcripts via Firecrawl. All 8 videos below were opened.
- `yt-dlp` is NOT installed (checked: command not found) and the brief forbids installing it. ffmpeg exists, but with no way to download, **no video was downloaded and the `hyperframes:reverse-any-video` skill was not run**. Cut lists below are derived from transcripts only and are marked as such.
- YouTube transcripts carry no timecodes. "Seconds until X" is therefore **estimated from the position of that line in the transcript as a share of total length** (assumes steady speech; error maybe +/-20 s). Values I could not place are "unmeasured". Anything about on-screen visuals that is not in the transcript or description is "unmeasured".
- Total length is exact (YouTube metadata).
- Gaps: only 8 HashKey winners were reachable; none of the Mar 2026 Horizon winners (FlowLink, hashpay etc.) were opened, and no non-HashKey (ETHGlobal / other DoraHacks) videos were opened. The brief said to add those "if needed to reach 6"; 8 HashKey winners was enough.

## Per-video table

| # | Project | Hackathon / place | URL | Length | Real product first appears | Magic moment | Intro | VO | Sponsor tech on screen | Refusal / limit moment | Captions | Music |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Nalvis-HSK | India, AI Agent Trading, **1st** | https://youtu.be/blSntfnf5yk | 3:34 (214 s) | 0:00 measured (dashboard visible behind the 7.9 s title overlay); real app flow from 7.9 s | ~162 s measured (mainnet swap on explorer); receipt verified, all checks pass by ~194 s | 7.9 s title overlay on live dashboard; no separate logo card; end card 205-213 s | Plain spoken, 141 wpm measured (498 words); no VO 5.9-7.9 s and 8 further gaps of 1-7 s | HSKSwap swap, block number, vault receipt event, Blockscout-style proof, Ledger WebHID mentioned; HSP not used | Yes, spoken: "Wait is a meaningful decision"; "a request alone does not send a trade"; owner pause/revoke | Yes, burned-in lower-third on every scene | No (silent between VO lines; no bed) |
| 2 | Avow | India, AI Agent Trading, **2nd** | https://www.youtube.com/watch?v=gcFXVzNNj0k | 2:15 (135 s) | 0:00 measured (live product site is frame 1); real explorer tx at ~20 s | ~66 s measured (note sworn in swap tx ~10-25 s, settled and graded by ~66 s) | 0 s logo; no intro card; 5 s end card at 130-135 s | Plain spoken, 120 wpm measured (255 words); 7 gaps of 2-4 s | HSKSwap, HSK Chain mainnet explorer decode, ERC-8004 identity registry on HSK mainnet | Yes: "every refusal is on the record", "Every decline carries the model's own reasons"; "mostly declines because thirty days of real data say one-sided trades lose after fees" | Yes, burned-in dark caption bar on every scene | Continuous audio bed under VO (never silent), music unverified by ear |
| 3 | All Agent ID | India, Agent Payments (HSP), **1st** | https://www.youtube.com/watch?v=9yGHiC2tShw | 5:17 (317 s) | ~8 s designed UI cards; real product UI ~112 s (+/-8 s), full-screen app ~128 s | ~208 s measured (refusal ~165 s, owner approval ~200 s, "three payments, one refused, one escalated" card ~208 s) | 0 s logo; no intro card; 36 s end card/tagline at 281-317 s | Human, 135 wpm measured (707 words); near-continuous | HSP orders signed with agents' own wallets, HSP gateway settle, tx hash receipt, HSK mainnet contract, "Why HSK and HSP" section ~4:30 | Yes, two: unverified payee refused, over-limit payment escalates to owner who approves in Claude. Recap line "Three payments made, one refused, one escalated" | Yes, small bottom line on every scene | Continuous audio bed under VO (never silent), music unverified by ear |
| 4 | Waypoint | India, Agent Trading, **3rd** | https://www.youtube.com/watch?v=VYWOECWNSuU | 0:43 (43 s) | ~5 s est. (hook then draft UI) | ~15 s est.: plain-English view becomes a draft with every limit written out | 0 s | Fast, ~170 wpm, human or synthetic (unmeasured); tight script | HashKey Swap pool price vs market line; strategy log contract on HSK mainnet (named in VO and description) | Yes, spoken: "The model can confirm, shrink or skip an entry. The limits are code and the model can't change them"; "even the times it does nothing" | unmeasured | unmeasured |
| 5 | Helm | Japan, AI, **1st** | https://www.youtube.com/watch?v=A2H8rWeHW5w | 0:46 (46 s) | ~3 s est. (starts "Welcome to Helm. To get started, claim the Helm faucet") | ~15 s est.: first prediction-market trade | 0 s | Short walkthrough VO, ~125 wpm, tutorial tone | Unmeasured (transcript names no sponsor tech). Note: uploaded 2026-03-20, three months BEFORE the Japan edition, so it is a reused earlier product tour, not an edition-specific demo | None in transcript | unmeasured | unmeasured |
| 6 | AllScale Agentic Commerce Gateway | Japan, DeFi, **1st** | https://youtu.be/FoAIZjzFEGI | 11:32 (692 s) | unmeasured (no transcript, no description) | unmeasured | unmeasured | unmeasured | unmeasured | unmeasured | unmeasured | unmeasured |
| 7 | Astrail | Japan, DeFi, **2nd** | https://www.youtube.com/watch?v=o3Q8mA685YU | 1:26 (86 s) | ~10 s est. ("We start by adding a few real URLs..." after a 10 s self-intro) | ~55 s est.: approves AP2-style mandate, then HSP + x402 testnet USDC payment runs; receipt + HashKey testnet tx link ~65 s est. | ~10 s spoken intro ("Hi, we are Astrail...") | Human, friendly, ~140 wpm, non-native English, ends with 15 s roadmap | HSP + x402 testnet USDC, HashKey testnet explorer tx link, HSP receipt | Mandate approval gate (limits agent to one booking). Hotel booking stated as mocked (honest). No refusal shown | unmeasured | unmeasured |
| 8 | Maneki AI | Japan, AI, **2nd** | https://youtu.be/To45M4uIKN0 | 3:21 (201 s) | unmeasured (no transcript) | unmeasured | unmeasured | unmeasured | unmeasured; description does not mention HSP/EAS/HSKSwap, only "HashKey Chain Horizon Hackathon Japan" | None in description; claims "every entry, adjustment and exit is logged with the reasoning" | unmeasured | unmeasured |

Estimate arithmetic for rows 1-3, 7: the line's character position in the transcript divided by total transcript length, times the video length. Treat as +/-20 s.

## What dragged (from transcript structure; visuals unmeasured)
- **Nalvis (3:34):** the first ~100 s is narrated architecture (mandate fields, keeper, strategist/fitter, authorization vs confirmation) before the "public mainnet agent" is shown. The transcript pauses at "Missing or stale information remains explicitly" (sentence cut mid-line), suggesting a dense unbroken VO block. Vocabulary is internal ("fitter", "committed proof files", "OCI").
- **All Agent ID (5:17):** about 110 s of hook, problem statement and an explained flow before any product; plus a repeated tagline 3 times ("A wallet lets an agent spend. All Agent ID lets it be trusted") and a roadmap tail of ~35 s. Story is strong enough that judges still got the refusals.
- **Astrail (1:26):** 15 s roadmap tail and 10 s self-intro; the mocked hotel is admitted in VO.
- **Avow (2:15):** little drag; one idea per line.
- **AllScale (11:32):** length alone is a drag; contents unmeasured. It still won 1st, so the length did not disqualify it (its moat was the compliance stack, not the video).
- **Waypoint, Helm (43-46 s):** nothing drags, but neither shows a refusal on screen in the transcript beyond VO claims; Helm is a feature tour, not a story.

## Cut lists (transcript-derived, NOT frame-measured)
`hyperframes:reverse-any-video` needs the video file; no downloader was available, so these are beat sequences with estimated timecodes (+/-20 s), shot types inferred from narration only.

### Avow (135 s, best structure of the set)
| est. time | beat | shot type (inferred) |
|---|---|---|
| 0:00-0:08 | Hook: "Every AI trading bot claims an edge. None can prove it." | title or voice over UI (unmeasured) |
| 0:08-0:15 | Name + "live on HSK Chain mainnet" | product/web (unmeasured) |
| 0:15-0:35 | Swear a note in same tx as the swap; explorer decode with caption | explorer screen with caption |
| 0:35-0:55 | Vault enforces mandate; agent can tighten but not loosen; every refusal recorded; decline reasons | app/vault view with caption |
| 0:55-1:10 | Anyone settles a note; outside keeper wallet | explorer + caption |
| 1:10-1:25 | Grading and trade-limit ladder | app view with caption |
| 1:25-1:50 | League: Avow (declines) vs Bold and Fade baselines | league page |
| 1:50-2:05 | ERC-8004 identity registry on mainnet | explorer |
| 2:05-2:15 | Plain-language Q&A from vault state, tagline | chat UI, end line |

### All Agent ID (317 s, best story and best refusals)
| est. time | beat | shot type (inferred) |
|---|---|---|
| 0:00-0:20 | Story hook: Nova earned $3, hired designer, refused scammer | unmeasured |
| 0:20-1:10 | Problem: agents can pay but can't trust | explainer visuals (unmeasured) |
| 1:10-1:50 | What it is, one-payment flow summary | diagram (unmeasured) |
| 1:50-2:10 | Nova asks for its own account: KYC verified, 50 USDC, $5/payment, $15/day | terminal/agent chat (inferred) |
| 2:10-2:40 | Atlas pays Nova: HSP order created, signed, confirmed, balance 53 | agent log |
| 2:40-3:05 | Nova pays pixel.design $2, tx hash receipt | agent log + receipt |
| 3:05-3:25 | ghost.design refused before signature, $0 moved | agent log |
| 3:25-3:55 | studio.video $2 = 4x limit, stops, owner replies "Approve it" in Claude, settles | agent chat |
| 3:55-4:10 | Recap: 3 paid, 1 refused, 1 escalated; audit timeline | timeline page |
| 4:10-4:50 | Real infrastructure proof; why HSK and HSP | explorer + text |
| 4:50-5:17 | Roadmap, closing tagline | end card |

### Nalvis-HSK (214 s, best "real tx" ending)
| est. time | beat | shot type (inferred) |
|---|---|---|
| 0:00-0:05 | "Here is the live system and its proof" | unmeasured |
| 0:05-1:40 | Thesis, mandate fields, Ledger blind signing, keeper, strategist/fitter, Wait as a decision, receipts | explanatory visuals/diagrams (unmeasured) |
| 1:40-2:45 | Public mainnet agent feed; evidence; mandate; ops view; activity; co-pilot | dashboard tour |
| 2:45-3:05 | Main swap: 1 USDT out, 11.39 WHSK back, block 29,644,690, receipt seq 6 | explorer |
| 3:05-3:20 | Independent verifier, 18 checks pass | verifier page |
| 3:20-3:34 | Close: "bounded execution with the main swap anyone can inspect" | end line |

## Patterns winners share
1. **Show a refusal, not just success.** The three strongest (All Agent ID, Avow, Nalvis) each include a decline/limit/wait moment, narrated explicitly. All Agent ID gives it two scenes plus an owner-approval escalation. Waypoint only claims it in VO and still took 3rd.
2. **Proof ending: a real mainnet tx or verifier result, last third.** Nalvis (swap + block number + 18 checks), All Agent ID ("every hash can be checked on chain"), Avow (explorer decode, ERC-8004 registry on mainnet). Astrail's testnet link and mocked hotel is the same beat, weaker, and placed 2nd.
3. **One-line positioning, repeated at the end.** "A wallet lets an agent spend. All Agent ID lets it be trusted." / "Avow. Hold an AI trader to its word." / "Say the view, Waypoint trades it."
4. **Named, concrete scenario with numbers.** Nova, Atlas, $3, $5/payment, $15/day, 1 USDT to 11.39 WHSK. Numbers make it feel real.
5. **Length clusters.** Top-3 India winners: 2:15 / 3:34 / 5:17; Japan winners: 0:46 / 1:26 / 3:21 / 11:32. Under 1:30 and 2:15-3:30 both placed; the median of the 8 is about 2:50. Very long (11:32) also won, so length is not decisive, but the two clearest narratives are 2:15 and 5:17.
6. **Claim then show.** The fastest openers (Avow ~8 s hook, Waypoint ~5 s, Helm ~3 s) get the product on screen within ~15 s; the slower ones (Nalvis, All Agent ID) front-load about 100 s of explanation and still won on substance.
7. **Honest scope stated in video.** Astrail says the hotel is mocked; Avow says its own agent mostly declines; Nalvis says "blind signing". Candour reads as credibility.
8. **Sponsor tech named in VO.** All Agent ID has a dedicated "Why HSK and HSP" beat; Nalvis and Avow name HSKSwap and mainnet. Maneki, from its description, names none (it still took 2nd, so this is not required, but unmeasured).
9. **Caption layer (Avow) and music bed (All Agent ID)** appear on only one winner each; Avow's lower-third captions are the only visible aid for sound-off viewing. Not a shared pattern, but a cheap differentiator.

## Clichés a judge will be tired of
- Cold open with "Every AI agent can X, but none can Y" / "AI agents can already pay, but they can't trust" (Avow, All Agent ID, Nalvis all use it).
- "Last night an AI agent earned $3 ..." story hook with a named cartoon agent.
- Tagline repeated 2-3 times; closing "Thank you."
- Roadmap tail (SDK, more networks, smart-account modules) after the demo.
- "LLM proposes, deterministic checks decide" explained in prose with a diagram, then not shown failing.
- Plain-English chat that "trades by itself" (Waypoint, Maneki, Helm-style tutorial walkthroughs).
- "Live on mainnet" stated rather than shown with a clicked tx.
- Verbal admission that a piece is mocked (Astrail hotel, Waypoint paper mode) right where the payment should land.
- Pipelines read aloud as nouns: strategist, fitter, keeper, verifier, mandate, receipt, journal.
- Dashboard tour of tabs (feed, evidence, mandate, ops, activity) with no single moment of tension.
- Flat TTS-like/monotone dense VO with no pauses (Nalvis).
- Auto-captions with the project name misspelt ("Nelvis", "Nalvys", "HSB") signal no caption proofreading.

## Implications for Bathom (observations only)
- A refusal beat (the agent declining to post liquidity or the payer declining to pay for an absent block) matches the strongest pattern.
- The hour-close EAS attestation can serve as the "real tx the judge can click" ending.
- No winner shows a block-by-block metering moment; nothing here is a cliché for that.

## Sources
- BUIDL pages: https://dorahacks.io/buidl/50858 (Nalvis), /50650 (Avow), /50690 (All Agent ID), /50887 (Waypoint), /46727 (Helm), /46943 (AllScale), /46735 (Astrail), /46960 (Maneki).
- YouTube pages read for length, uploader, date, description, transcript: blSntfnf5yk, gcFXVzNNj0k, 9yGHiC2tShw, VYWOECWNSuU, A2H8rWeHW5w, FoAIZjzFEGI (no transcript), o3Q8mA685YU, To45M4uIKN0 (no transcript).
- Placements from `docs/research/raw/past-winners.md`.
- View counts are tiny (15-160), so judges' likely watch behaviour is not inferable from public data. Avow and All Agent ID are unlisted.


## Measured cut lists (reverse-any-video, 12-02)
Method: yt-dlp 720p/480p files, ffmpeg scene detect (0.08 and 0.25), freezedetect (n=0.003, d=2 s), silencedetect, whisper small.en word timings, one contact sheet per video for labels. Rebuild steps skipped. Scene boundaries are the 0.08 detections; labels from contact-sheet frames, so label timing is +/-4 to 8 s where noted `~`. Shot types: D designed, F raw screen footage, H footage framed in a designed scene. "Music" is inferred only from audio that never drops below -45 dB between VO lines (not checked by ear). Nalvis source is 836x480, the others 1280x720.

### Avow (135 s)
| time | dur | scene | shot | VO | music |
|---|---|---|---|---|---|
| 0:00-0:09 | 9 | Landing page "on-chain track record for AI traders", caption bar | F | on | bed |
| 0:09-0:13 | 4 | Note card (sworn statement) flickers in | F | on | bed |
| 0:13-0:19 | 6 | Note/ledger detail | F | on | bed |
| 0:19-0:29 | 10 | Explorer: txn details, decoded input | F | on | bed |
| 0:29-0:36 | 7 | Mandate rules page | F | on | bed |
| 0:36-0:42 | 6 | Ledger page | F | on | bed |
| 0:42-0:57 | 15 | Explorer contract/address (settle, keeper wallet) | F | on | bed |
| 0:57-1:10 | 13 | Calibration page, denomination ladder (grading) | F | on | bed |
| 1:10-1:35 | 25 | League table, agent pages Bold/Fade (scrolling) | F | on | bed |
| 1:35-1:44 | 9 | ERC-8004 reputation page and explorer | F | on | bed |
| 1:44-1:51 | 7 | Explorer contract | F | on | bed |
| 1:51-2:02 | 11 | Chat: "ask how it's doing" and live answer | F | on | bed |
| 2:02-2:10 | 8 | Landing again, "Live on HSK Chain mainnet" | F | on | bed |
| 2:10-2:15 | 5 | End card: wordmark, tagline, URLs | D | off | bed |

Measured: product first on screen 0.0 s (live site is frame 1). Magic moment (note sworn in the swap tx, then settled and graded) ~10-25 s shown, complete ~66 s. Logo/intro 0 s. VO 120 wpm (255 words, 0.0-128 s). Longest static hold 4.5 s (freezedetect), longest stretch without a scene change 25 s (scrolling). Cuts: 16 at 0.08, 0 at 0.25 (all soft transitions). Captions yes. Shot mix: 96% F, 4% D.

### Nalvis-HSK (213 s)
| time | dur | scene | shot | VO | music |
|---|---|---|---|---|---|
| 0:00-0:08 | 8 | "NALVIS" title over live dashboard | H | on | no |
| 0:08-0:09 | 1 | Landing hero "Ledger-governed execution" | F | on | no |
| 0:09-0:26 | 17 | Connect wallet / workspace, hardware-wallet webcam inset | F | on | no |
| 0:26-0:30 | 4 | Execution status | F | on | no |
| 0:30-0:55 | 25 | Edit mandate form (fields, date picker) | F | on | no |
| 0:55-1:01 | 6 | Calldata review before signing | F | on | no |
| 1:01-1:41 | 40 | Ledger device signing, webcam inset, form scroll | F | on | no |
| 1:41-2:19 | 38 | Public mainnet agent feed, chart, signed mandate, ops view | F | on (gap 1:50-1:57) | no |
| 2:19-2:26 | 7 | Dashboard transition | F | on | no |
| 2:26-2:54 | 28 | Decision history, copilot | F | on | no |
| 2:54-3:02 | 8 | Chart / mandate view | F | on | no |
| 3:02-3:14 | 12 | Explorer: mainnet swap tx | F | on | no |
| 3:14-3:25 | 11 | "Receipt sequence 6 verified", 18 checks terminal card | D | on | no |
| 3:25-3:33 | 8 | "Authority, execution and proof stay separate" diagram | D | on | no |
| 3:33-3:34 | 1 | End card NALVIS + URLs | D | on | no |

Measured: product on screen 0.0 s (as backdrop), real flow from 7.9 s. Magic moment (mainnet swap) ~162 s shown, verified by ~194 s. Logo/intro 7.9 s (overlay on live UI). VO 141 wpm (498 words; first line 0-5.9 s, then 7.9-191 s, closing 194-212 s). Longest static hold 14.8 s (mandate form, cursor only, ~32-47 s). Cuts: 14 at 0.08, 0 at 0.25. Captions yes. Shot mix: ~80% F (with webcam inset), ~15% D.

### All Agent ID (317 s)
| time | dur | scene | shot | VO | music |
|---|---|---|---|---|---|
| 0:00-0:23 | 23 | Hook "earned, hired, refused": +3.00, -2.00, Refused chips | D | on | bed |
| 0:23-0:39 | 16 | "Agents can pay. They can't trust each other" | D | on | bed |
| 0:39-0:59 | 20 | Seller / Buyer / Owner problem cards | D | on | bed |
| 0:59-1:17 | 18 | "Agent-to-agent payments": identity, owner rules, settlement cards | D | on | bed |
| 1:17-1:28 | 11 | "One payment, end to end" flow diagram | D | on | bed |
| 1:28-2:08 | 40 | Flow animation, then first real product UI ("Ask Nova", ~1:52 +/-8 s) | D then H | on | bed |
| 2:08-2:24 | 16 | Nova agent 50.00 balance, Atlas hires Nova (app in designed card) | H | on | bed |
| 2:24-2:40 | 16 | Nova signs with own wallet, HSP quote/signed order | H | on | bed |
| 2:40-3:05 | 25 | pixel.design poster paid 2.00; ghost.design refused (no identity) | H | on | bed |
| 3:05-3:20 | 15 | studio.video 20.00 exceeds limit, paused for owner | H | on | bed |
| 3:20-3:28 | 8 | Owner confirms with passkey | H | on | bed |
| 3:28-3:35 | 7 | Audit trail: 3 paid, 1 refused, 1 escalated | H | on | bed |
| 3:35-4:15 | 40 | "Real HSP orders, recorded on HSK Chain Mainnet" and "Trust needs the right rails" | D/H | on | bed |
| 4:15-4:41 | 26 | Roadmap cards (settlement networks, SDK, smart-account modules) | D | on | bed |
| 4:41-5:17 | 36 | End card: tagline and Thank you | D | on | bed |

Measured: first designed product UI ~8 s; real product UI ~112 s (+/-8 s, contact-sheet resolution), full-screen app ~128 s. Magic moment (refusal ~165 s, owner approval ~200 s, three-payments recap) completes ~208 s. Logo/intro ~0 s (hook text first; "All Agent ID" chip at ~8 s); end card 36 s. VO 135 wpm (707 words, whisper chunks merged; +/-10%). Longest static hold 2.4 s. Cuts: 26 at 0.08, 8 at 0.25 (most change is animation inside scenes, not cuts). Captions yes. Shot mix: ~55% D, ~45% H, 0% raw F.

### What the timing teaches for a 2:10 video with the product on screen by 0:07
- The two products shown first (Avow 0 s, Nalvis 0 s under the title) used raw screen footage; All Agent ID spent 112 s on designed explainer and still won, so a 7 s product open is optional for a win but is the cleaner choice at 130 s.
- Magic moment completion: 66 s (Avow, 49% of runtime), 194 s (Nalvis, 91%), 208 s (All Agent ID, 66%). Target it near 70 s of 130 (54%), leaving the last minute for proof and limits.
- Cut density: Avow 16 cuts in 135 s (one per 8 s), Nalvis 14 in 213 s (one per 15 s). Plan about 14-16 scenes for 130 s, none longer than ~25 s without a visible change.
- Longest static hold is 2.4-4.5 s in two of three videos; the 14.8 s hold (Nalvis, form fill) is the weakest stretch. Cap holds at ~4 s, and cut or speed up cursor-only moments.
- VO pace: 120-141 wpm. At 130 wpm, 2:10 holds about 250 words including the 5 s open; leave 1-2 s gaps for the proof beats.
- Burned-in captions on all three: add them (cheap, covers sound-off judges).
- Intro/logo: 0 to 8 s in all three, ending cards 5 s (Avow), 8 s (Nalvis), 36 s (All Agent ID, too long). End on a 4-5 s tagline card.
- The refusal/limit moment lands at ~2.5 minutes in the long videos; in 130 s put it between 0:60 and 1:30, right after the first success, and the on-chain proof after it.

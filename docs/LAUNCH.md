# LAUNCH

Status: draft 2026-11-29. Covers what the submission needs to exist, how the live demo runs, and how we get real users. Sources: `PRD.md`, `PRODUCT.md`, `research/RECON.md`, `research/SPIKES.md`. Size or format values that no source confirms are marked `unverified` and must be checked on the platform before the design pass exports anything.

Hard dates (WIB): draft submission 12-02, submit by 12-03 08:00 (closes 11:00 WIB, 13:00 KST), Demo Day 12-05, winners 12-06. HSP payments run on the QA testnet and the vault on mainnet 177. Every surface says so.

## 1. Surface list

Every surface uses the name `Bathom`, the tagline "Liquidity for HSKSwap, paid for by the block it was there." and the motto "Pay for the depth that was there." Handles: bathom.xyz, @bathomxyz, GitHub org `bathom-xyz`.

| # | Surface | Format and size | Where it appears | Content | Pass |
|---|---|---|---|---|---|
| 1 | DoraHacks BUIDL: logo | Square image; size `unverified` (check the BUIDL form; plan 512x512 PNG) | Gallery card, BUIDL page header | Wordmark or mark only | Design |
| 2 | DoraHacks BUIDL: cover image | Wide banner; size and ratio `unverified` (plan 1600x900 PNG, keep key content in the centre 80%) | Gallery card, BUIDL page top | Hero numbers: about $1M TVL, about 1% within 2% of price | Design |
| 3 | DoraHacks BUIDL: description | Markdown or rich text; length limit `unverified` | BUIDL page body | `submission/WRITEUP.md`, trimmed to fit | Copy |
| 4 | DoraHacks BUIDL: links | Repo, demo video, live app, bathom.xyz, X, Blockscout vault, EAS UIDs, Demo Day slides | BUIDL page link fields | See WRITEUP placeholders | Copy |
| 5 | Demo video | Target 1920x1080 MP4, 2-3 min. Max length, aspect ratio and host `unverified` (RECON has no video rule; VIDEO-PLAYBOOK says to check before recording) | BUIDL page, X pinned post | Script from `PITCH.md` plus the refusal moment | Video |
| 6 | Video thumbnail | 1280x720 PNG (`unverified`) | Host preview, X card | Hero numbers over the pool chart | Design |
| 7 | GitHub README hero image | Banner about 1280x640 PNG; GitHub social preview size of 1280x640 is `unverified` in our sources | Top of README, repo social preview | Wordmark, tagline, two numbers | Design |
| 8 | GitHub README GIF | Under 10 MB, 800-1000 px wide, 10-15 s loop (cap `unverified`) | README under the hero | Slider drag, then a feed line landing | Video |
| 9 | README tables | Markdown: track-requirement tables, real-vs-simulated table, contract addresses with tx links | README | PRD sections 8 and 9 | Copy |
| 10 | Web app `/` | Responsive, desktop first; hero numbers readable across a room | Judge link on BUIDL page | Hero, impact slider, feed, hourly reports | Design |
| 11 | Web app `/reports` and per-hour view | Same | Linked from `/` | Hour list, EAS and HSP links, in-band strip | Design |
| 12 | Web app `/verify` | Same | Linked from `/` and README | `npx bathom-verify <UID>`, copy button, example output | Design |
| 13 | `/.well-known/bathom-terms.json` | Signed JSON | Fetched by pay-agent | Payment terms | None |
| 14 | `/?demo=1` | Same as `/`, persistent label `Replay of recorded hour, not live` | Fallback and recorded clips | Replay of a recorded hour | Design |
| 15 | Operator and client consoles | Desktop, dense | Clips and Demo Day only, not linked publicly | Mandate headroom, chat, caps | Design |
| 16 | bathom.xyz landing | One page; may be the public app itself. Decision needed | X bio, BUIDL page | Problem numbers, how it works, roadmap, links | Design |
| 17 | Roadmap | Section on bathom.xyz plus a short block in README | Soft criteria (Q13 tie-breaker) | Must shipped, Should next, dated | Copy |
| 18 | X avatar | Square, 400x400 (`unverified`) | @bathomxyz | Mark | Design |
| 19 | X header | 1500x500 (`unverified`) | @bathomxyz | Tagline, URL | Design |
| 20 | X pinned post and 3-5 progress posts | Text, image 1200x675 (`unverified`), video clip | @bathomxyz | Spike numbers, first mainnet position, first attested hour, first payment-safe | Copy |
| 21 | Demo Day slides | 16:9, 1920x1080, 6-8 slides. Slot length `unverified` (selection announced 12-04) | Demo Day 12-05, linked from BUIDL page | Mirrors `PITCH.md` | Slides |
| 22 | OG image | 1200x630 PNG (`unverified`) | Link unfurls on X and Telegram | Hero numbers | Design |

Design pass inputs: DESIGN.md and tokens, the three hero numbers, the pool-depth chart from spike data, real tx links once they exist.

## 2. Live demo plan

### 2.1 Seeded data

- Snapshot of the last 24-48 h of real run history (actions, heartbeats, 24 MeterHour reports with EAS UIDs and HSP payments), exported nightly and committed as demo data.
- A recorded hour with a recentre, an hour with about 94% of blocks in band, and a zero-pay hour.
- WBTC/USDT tick data cached in the bundle so the slider works with the network blocked.
- Recorded clips, 20-40 s each: recentre with reason; the `BandTooWide` revert on Blockscout; kill switch from the owner wallet; `trip()` on a fork; an HSP flow reaching payment-safe; `bathom-verify` exit 0 and a mismatch exit 1.

### 2.2 Happy path (about 2 minutes live)

| Step | On screen | Point made |
|---|---|---|
| 1 | `/` hero: depth within 2%, impact for a $200 sell with and without Bathom (0.445% today; with-Bathom figure `[NEED: measured in M1]`) | The problem in one number |
| 2 | Drag the slider from $10 to $2,000; both figures move in under 300 ms | Computed, not typed in |
| 3 | Feed: latest recentre line with reason; click the tx to Blockscout | On mainnet 177 |
| 4 | Report row: `held in 1,692 of 1,800 blocks (94%), owed 0.94 of 1.00 USDC, HSP payment-safe` | What the client pays for |
| 5 | Terminal: `npx bathom-verify <UID>`; output matches the attestation | Re-run it |
| 6 | Zero-pay hour: `Paying 0. No order created.` | No depth, no payment |
| 7 | Mandate line with the reverted tx on Blockscout | The vault rejects a wide range |
| 8 | Footer: heartbeats and the label that HSP is on QA testnet | Disclosure |

Steps 1 to 4 need only the public page and cached data. Steps 5 to 8 can each be swapped for a recorded clip without changing the story.

### 2.3 Fallback ladder

1. Live data degraded: the page serves the last good snapshot with `Data is 3 min old`.
2. Live page down: `?demo=1` (replay, labelled, no RPC, no keys).
3. Screen share broken: play the recorded video, then the clips in order.
4. Everything down: the slides carry screenshots with tx hashes; speak the numbers.

### 2.4 One-click reset

One button on the operator console, or `npm run demo:reset`: clear demo session state and chat history, reload the seeded snapshot, set `DEMO_MODE_DEFAULT` off, restore the stage recentre threshold if it was lowered (R11; labelled when lowered), reload `/`. It never touches the vault, keys or mainnet state. `[NEED: confirm the command or button exists in the build]`

### 2.5 Pre-demo checklist

Run at 09:00 and 21:00 WIB daily through 12-06 and 30 minutes before the slot. KST is 2 h ahead of WIB.

| Check | Pass condition |
|---|---|
| Operator wallet gas | More than 7 days of gas |
| Pay-agent wallet gas and QA testnet USDC | Covers the next 24 hourly payments `[NEED: amount]` |
| Vault position | In range, notional at most $250, not paused, `tokenId` nonzero |
| mm-agent heartbeat | Seen under 60 s ago |
| pay-agent heartbeat | Seen within the last hour |
| Latest MeterHour | Attested for the previous hour; UID resolves on EAS |
| HSP status | Last payment payment-safe, or `blocked` with a stated reason; Render egress IPs on the QA sheet (D11) |
| RPC | Primary and second RPC answer; `getLogs` works |
| `/health` | Commit matches the frozen release, DB ok, last block fresh |
| Anthropic key | Spend cap not reached; one test question answers |
| Owner wallet | Extension unlocked on the demo laptop; backup clip ready (R12) |
| Offline test | Network off: `?demo=1` loads and the slider works |
| Browser | Incognito, 1920x1080, zoom set so hero numbers read from across the room |

### 2.6 If a dependency fails mid-demo

| Dependency | What the audience sees | What we do |
|---|---|---|
| HSKSwap RPC | Stale-data banner, last snapshot | Say so and continue on the snapshot; switch to the second RPC afterwards |
| Blockscout | Tx link does not load | Point to the tx hash and EAS UID on the page; play the clip |
| Render web | Page errors | Open `?demo=1` on the fallback `[NEED: second deploy or local build]` |
| mm-agent | `Market maker paused` or a heartbeat gap | Use it: this is the zero-pay story (F7) |
| HSP QA gateway | Payment row `HSP blocked` or pending | Say HSP runs on QA testnet and is outside our control; show the recorded payment-safe clip and earlier payment txs |
| Claude API | `Chat is unavailable. Controls still work.` | Show the recorded chat clip |
| Owner wallet | No signature prompt | Play the recorded kill-switch clip |
| APRO off-chain read | Reference shows TWAP only | Say so; the vault never reads APRO on chain |
| Supabase | Feed empty | `?demo=1` |
| Venue network | Nothing loads | Offline build and video from the laptop; screenshots in the slides |

## 3. Real users plan

Goal: 5 to 10 people open the live app and report back by 12-02, so quotes can go in the submission. We approach only the public channels below. We do not contact or approach other hackathon teams or participants.

### 3.1 Where

| Channel | Who is there | Ask |
|---|---|---|
| HSK Chain community channels listed on the hackathon page `[NEED: links]` | Builders and users of HSKSwap | Open the public page; read one hourly report |
| HashKey Telegram | Organisers and community | Same, plus the recommended-products question RECON flags |
| DeFi and LP people in our own contacts, and public Uniswap V3 LP communities | People who size ranges for a living | Run `bathom-verify` on one hour and say whether it matches |
| Token-project operators in our network | People who have priced or hired a market maker | Read an hourly report as the client would |

The few on-chain LPs on HSKSwap are public, but we do not message wallets cold. We post the finding publicly and let people come.

Posts follow `PRODUCT.md`: numbers, units, limits first, no profit claims, no exclamation marks. Each states the QA-testnet split for HSP and that we run both agents in the demo.

### 3.2 What each person does

| Person | Task | Time |
|---|---|---|
| DeFi or LP person | Open the page, drag the slider, run `npx bathom-verify <UID>` for one hour, report match or mismatch | 10 min |
| Token-project operator | Read one hourly report and one zero-pay hour; say what they would still want to check | 5 min |
| HSK Chain community member | Open the page cold on a phone and a laptop; say in one sentence what they think it is | 3 min |

Three questions for everyone: what did you think this does, where did you stop trusting it, what would make you use or pay for it.

### 3.3 Capture with consent

- Ask first: "May we quote you, and how should we credit you: name, handle, or anonymous?" The default is no quote.
- Keep the consent text, date and channel beside each quote in a private sheet. Nothing goes public without a written yes.
- Count only what we can count: people who reported opening the page, `bathom-verify` runs reported, mismatches reported, written answers received. State them as counts with a date, never as growth.
- Do not quote anything a person says about returns or about their own funds.
- Writeup line: `[NEED: N users tried it, N verify runs, N quotes with consent]`. If N is under 5, state the real number.

# D5 review (2026-12-01)

Rendered locally from the canvas files with the Design type's runtime (Playwright, Chromium), at 1280 and 390. Canvas: https://claude.ai/artifact/56u5E9bxpEmz3SJR9wtefL · deck: https://claude.ai/artifact/V7dWWAcoDPeEW17sRyJ3sX

## Drift
- Colour: dominant pixels on Home, Console, Vault and Client are exactly ground `#0E2A24`, surface `#173A32` and echo-1 `#2C4A43`. Coral only on our band, primary buttons and not-held blocks.
- Type: `document.fonts.check` true for Martian Mono 700 and Atkinson Hyperlegible Next 400 on every screen; headings resolve to Martian Mono, not a fallback.
- Assets: logo, icons and empty-state marks are drawn from the echogram cells and sonar arcs; no library shapes. Motion is transform and opacity only, no loops.
- No horizontal scroll at 390 on any screen; no runtime errors (only the claude.ai-hosted logo images 404 locally).

## Usability (fixed on the canvas, republished)
1. Headline set in 3 lines at 1280 with "there." alone; IDENTITY wants 2. Headline box widened to 1180px.
2. Latest-hour line broke a hash mid-string; HSP/EAS refs now sit on their own line.
3. Pre-mint: the disabled With/Without toggle still showed "With" pressed. Disabled now reads as disabled.
4. Phone: the 1,800-block strip (60 × 30) was taller than the hero trace, breaking "never louder than the hero". Now 90 columns × 6px, legend indent removed.
5. Vault owner controls wrapped, leaving Unpause on its own row. One button row and one reason line.

Main action within 5 s: yes on every screen (coral primary per screen, conventional nav). Not run: an `impeccable` critique pass; this was a render review against IDENTITY and the brief.

## Attention test
`docs/design/attention.png`: the D1 field with our cover, sample hero and pre-mint hero under it. The field is white pages, near-black dashboards and GitHub READMEs; ours is the only full colour field, and the coral band reads at thumbnail size. The cover and the sample hero win the first glance.

Risk: the **pre-mint hero** is a flat green field with one note. Until T07b mints, the live `/` shows that state, so the bold move is missing on the real page. The cover and README use the sample trace, labelled Sample.

## Freshness
`~/hackathon-identities.md` lists only Grudge (blue). Bathom shares no hue, type pairing, art medium or bold move with it.

## Impeccable critique (12-01, dual-agent)
Design review (Opus) + detector and in-page overlay (Sonnet). Score **23/40, Acceptable**: strong authored hero, category-standard body; weakest on Flexibility (1) and Help (1). Detector: 6 of 8 screens clean; Console had an h1→h3 skip, a browser-default placeholder at 3.3:1, and two one-word last lines.

Fixed on the canvas and deck (owner chose all issues):
- "Held" now means only "liquidity was there": "swap held" → "swaps paused", Client "Held hours" → "Waiting for owner approval"; raw statuses (`payment-safe`, `paused_for_owner`) shown as words.
- Coral = we were there (D31): strip held = echo-2, not held = empty echo-0 with counts; the paused hour is now a quiet empty row. Canvas, spec board, motion board, deck slide 6.
- High-stakes controls: "Approve 1.00 USDC to 0x5a1E…9c02"; Owner controls moved to the top of Vault with what Pause does; disabled Unpause looks disabled.
- One band format everywhere: "$58,710–$59,890 per WBTC (−0.7% / +1.3%)"; ticks explained (1 tick ≈ 0.01%).
- Public CTA: "Operator console" outlined; hero actions "See what the client paid" + "Compare without us" (drives the With/Without toggle).
- Sample by default (D31): banner "Sample data, not live…" on `/`; "HSP payments on QA testnet" in the status line; a one-paragraph "how a block counts" under Hourly reports.
- Detector items: heading order, themed placeholder (#93AFA5), `text-wrap: pretty`.
- Minor: report figure first, stop-loss as "trips below $120.97", History sticky Hour column + scroll hint, recentre count matches its links, operator tabs gain Run history and Client, sign-in names the expected wallet, Client network stated once. Sample numbers made consistent (hourly cap 0.95, so only the full 13:00 hour waits for approval).
- Deck: eyebrow labels removed (craft-floor ban).

Not done (product calls, not visual): direct mandate editing without chat; copy buttons on every hash; per-hour paid amounts on the echogram itself. (All three done in the 12-01 rounds below.)

## Critique rounds toward 32/40 (12-01)
Same method every round: A = Opus design review, B = Sonnet detector + Playwright measurements, isolated and parallel, a fresh reviewer each time. In-page overlay not run: the skill ships no browser bundle and a local server was not permitted, so B measured through Playwright route interception instead.

| Round | Score | Main changes before it |
|---|---|---|
| 0 | 23 | (earlier session, before fixes) |
| 1 | 28 | one top bar on every page; Copy on every hash; Console width stepper → same proposal card; `/` Enter Esc; Undo after Confirm; "How Bathom works" + glossary; paid-per-hour row under the echogram; wrong-network states; refused card offers the widest allowed |
| 2 | 30 | one sample trace on Home/Console/Vault; 200 ticks = ±1.0% everywhere; Vault bars all fill toward the limit; Sample banner on every app page; History filter, CSV, row links |
| 3 | 28 | price axis on Console/Vault; glossary on every page; History cards on phone; Home order: proof right after "How it works" |
| 4 | 29 | counting rule named once (band ~±1%, counts within 2%); USDC everywhere; EAS proof inline; History range + hash search |
| 5 | 30 | dotted terms open the glossary; over-cap approval states the overage and the new daily total; Client "payment failed"; History loading/unavailable |
| 6 | 31 | Ctrl+Enter / Esc on the proposal card only; paid cells no longer reuse the depth colour; withdraw approval before the run; ±2% marker on the trace |
| 7 | 28 | sample sums agree (paid today 12.18); stop-loss 11% above; skip links; Console strip shortened |

Read: the canvas sits at 29-30 with about ±1.5 of reviewer variance; each fresh reviewer finds new P2s. Detector: 6 of 7 screens clean; Client's `tight-leading` is its 46px display h1 at 1.12 (false positive). Last round's two P1s (History column clip at 1280, ±2% marker on the wrong edge) are fixed after round 7 and not re-scored.

Fact fix: the canvas said Pause leaves the position in the pool. `BathomVault.pause()` and `trip()` call `_exit()`, so both pull the liquidity out; Vault copy and glossary now say so. Check `apps/web` Vault copy at D6.

Recurring suggestions not taken (bigger moves, owner's call): one hero proof figure instead of the stat line; Console without its own echogram; History hashes as the copy target instead of Copy buttons; batch approve on Client.

Round 8 (12-02, owner chose one structural round, then D6 whatever the score): Home leads with one proof figure ("1,692 / 1,800 blocks paid for in the last full hour"); Console drops its echogram; History and Client hashes copy themselves (dotted underline + copy icon). Scored by two independent design reviewers, averaged: **30 and 31 → 30.5/40**. Both gave 4s on Error prevention or Error recovery; both still mark Home as too long and Aesthetic 2-3. After scoring: Console's width stepper hides while a proposal is open; the Home lead states the 2% counting rule first and the 1% aim second.

Canvas published (version 26). The canvas sources D6 builds from are copied to `docs/design/canvas/*.dc.html`; screenshots in `docs/design/app/` are refreshed from them. D6 must also carry: Held.tsx reject copy ("can still be approved"), the Approve label with payee and overage line, Pause copy (pulls the liquidity out).

Still open from the reviewers (not done): Home length (move Pool depth / Agent actions to History or behind one disclosure); Vault Pause with an inline confirm and more weight when the owner is connected; one hash pattern on every screen (Home and Vault still use boxed Copy buttons); a block strip beside the Client approval.

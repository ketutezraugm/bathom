# DESIGN BRIEF: Bathom

For Claude Design (Phase D4). Written 2026-12-01 from `docs/IDENTITY.md` (locked, direction C "Echogram"). Build on the **Bathom Echogram** Design System only; never another system and never none.

## Goal and audience

Bathom is a market-making agent that keeps liquidity in an HSKSwap pool (WBTC/USDT) inside on-chain limits, and a client payment agent that measures that liquidity block by block and pays through HSP only for the blocks it was there.

- **Judges** open the public page cold for 30 seconds to 3 minutes, often on a projector. They must understand the claim and see it working.
- **Client operator** (a token project's treasury person) asks "did we get what we paid for?".
- **MM operator** sets the mandate, watches the position and adjusts it by chat. Real funds are at stake: every control shows its limit beside it, and nothing moves money silently.

Voice: a trading-desk ops lead writing the shift log. Plain, exact, numerate; limits before results; no hype, no exclamation marks, no profit or APY claims. Every number has a unit and a time.

## Principles (DESIGN-PLAYBOOK section 1)

1. Familiar structure: standard nav, a clear hero with the main action, normal forms. A judge never wonders where to click.
2. Distinctive surface: the identity lives in colour, type, the echogram, motion and microcopy.
3. One bold move per key surface, everything around it calm.
4. It must win the first glance against the competitor field (dark dashboards with yellow/amber/teal accents, Inter + mono, big ticker numbers, product mock cards).
5. Craft shows in states, details and responsiveness.

## Identity tokens (pasted from IDENTITY.md)

### Colour

Dark throughout: no light surface. One variable carries colour: coral means our band, our liquidity and the primary action, and nothing else.

| Token | Hex | Role | Area |
|---|---|---|---|
| `--color-ground` | `#0E2A24` | Page ground (deep kelp, tinted, not near-black) | ~70% |
| `--color-surface` | `#173A32` | Panels, cards, table rows | ~15% |
| `--color-ink` | `#E8F1EC` | Text | ~3% |
| `--color-muted` | `#93AFA5` | Secondary text, outlined-control borders, axis labels | |
| `--color-primary` | `#FF8370` | Coral: our band, primary buttons, links on hover | ~12% with the ramp |
| `--color-primary-hover` | `#FFA394` | Primary button hover | |
| `--color-primary-active` | `#E5705E` | Primary button pressed | |
| `--color-focus` | `#FFD9CF` | Focus ring, 2px, 3px offset | |
| `--color-line` | `#2C4A43` | Hairline rules and dividers (non-interactive only) | |
| `--color-disabled-bg` | `#2C4A43` | Disabled control fill | |
| `--echo-0` | `#143530` | Echogram: no liquidity | |
| `--echo-1` | `#2C4A43` | Echogram: other liquidity (full range) | |
| `--echo-2` | `#8E5A50` | Echogram: band edge | |
| `--echo-3` | `#FF8370` | Echogram: band | |
| `--echo-4` | `#FFD9CF` | Echogram: band centre (strongest return) | |

Contrast (WCAG 2.x): ink on ground 13.25 · ink on surface 10.80 · muted on ground 6.48 · muted on surface 5.28 · coral on ground 6.35 · coral on surface 5.17 · ground on coral 6.35 · ground on hover 7.94 · ground on active 4.95 · focus on ground 11.69 · echo-2 on ground 2.71 (graphic) · line on ground 1.58 (decorative only).

### Type

| Role | Face | Setting |
|---|---|---|
| Display: headings, hero numbers, logo | **Martian Mono** (Evil Martians, OFL, https://fonts.google.com/specimen/Martian+Mono) | weight 700, `font-stretch: 112.5%`, letter-spacing -0.02em, sentence case |
| Figures that change, logs, hashes, axis labels | Martian Mono | weight 400, `font-stretch: 100%` |
| Text: body, labels, buttons | **Atkinson Hyperlegible Next** (Braille Institute / Applied Design Works, OFL, https://fonts.google.com/specimen/Atkinson+Hyperlegible+Next) | weights 400 and 700 |

Scale (px): `--text-xs` 13 (build hash, legal only) · `--text-sm` 15 (labels, captions, chart axes and legends; the floor for chart text) · `--text-md` 16 (body) · `--text-lead` 20 · `--text-h3` 22 (section headings) · `--text-h2` 32 (key figures in panels) · `--text-h1` clamp(28px, 3.6vw, 50px) (two lines at 1280) · `--text-display` 96 (hero number). Line height 1.5 text, 1.12-1.15 display.

### Space, shape, borders

Spacing 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96. Content max 1280px, side gutter clamp(16px, 5vw, 80px). Radius **0** everywhere. Borders: 1.5px outlined controls (muted), 1px rules (line). No shadows.

### Motion

Budget **measured**. `--duration-instant` 100ms (press, hover) · `--duration-quick` 200ms (toggles, value changes, data arriving) · `--duration-deliberate` 320ms (panels, page changes) · `--duration-signature` 800ms (signature only). `--ease-out` cubic-bezier(0.2, 0, 0, 1) entering · `--ease-in` cubic-bezier(0.4, 0, 1, 1) leaving. No springs; transform and opacity only; reduced motion shows the end state.

**Signature motion:** when an hour closes, its column on the echogram brightens once (opacity 0.6 → 1, 800ms, ease-out) and the hour's report line slides in 8px from the right. Once per hour; no continuous loops.

### Rules from the 12-01 critique

- Never `tabular-nums` on Atkinson (it widens "," and "." into "0 . 448%"); changing numbers go in Martian Mono.
- Chart text 15px minimum.
- The hourly block strip is secondary: held = `--echo-2`, not held = empty `--echo-0`, with a key and both counts (D31).
- Status line ("Position · mm-agent · pay-agent") under the hero actions.
- Every chart has `role="img"` and a plain-language label; slider results announce via `aria-live`; `::selection` coral on ground.

### Not this

- Direction A "Sounding" (cobalt field, Schibsted Grotesk, seabed profile): too close to the owner's past project Grudge (blue).
- Direction B "Meter" (light page, magenta, Young Serif, 1,800-cell tape as hero).
- A light lower page under a dark hero; the kelp + Schibsted mix.
- The field's look: near-black dashboards; yellow, amber or teal accents; Inter + mono; heavy condensed caps; a huge ticker on black; a product mock card under the headline.
- Past identity Grudge (blue).
- DESIGN-PLAYBOOK section 4 clusters, especially near-black + neon + glow: stay tinted kelp, matte coral, no glow, scanline, blinking cursor or terminal costume. Also banned: purple-blue gradients, glass, blobs, cream/serif "old money", broadsheet pastiche, neobrutalism, SaaS card grids, icon-in-rounded-square rows, emoji icons, fade-up-on-scroll, parallax, bouncy springs, spinners where a skeleton fits, stock or library art.

## Surfaces

Screenshots of the real app (plain grey theme, 12-01) are in `docs/design/app/` at 1280 and 390. Redesign those screens with the same flow and content; never invent screens. Populated states that don't exist live yet use the sample copy below and are labelled "Sample".

### 1. Public live pool `/` (demo path, first) · `home-1280.png`, `home-390.png`
Pattern: landing page. Nav (logo left; Live pool, Run history, Client, Operator console as the one filled button), hero (headline, lead, two actions, status line), then sections.
**Bold move:** a 24-hour echogram across the full width of the hero: x = time (72 columns, one per 20 min), y = price (28 rows, 0.3% each, centred on the current price), colour = liquidity on the echo ramp, square cells with 1px gaps. Price axis at left ($61,600 / $59,124 / $56,650), "24 h ago" and "now" below. With/Without toggle above it removes our band.
States: **sample 24 h** (band holds near price, recentres in steps) · **before first mint** (full-range liquidity only, centred note "No band yet. After the first mint, a coral band holds near the price and the trace fills one column every 20 minutes.", toggles disabled) · loading (cell skeleton in echo-0) · chain data unavailable ("Chain data is unavailable right now.").
Sections below, calm: Pool depth and price impact (two figures: "$882 · Pool depth within 2% of the price" and "0.448% · Impact of a $200 sell today. Same with or without us until our first mint."; a line "About 1.0% of this pool's value is within 2% of the price."), Try a size (Sell/Buy toggle, size slider $10-$1,000, result sentence), Hourly reports (latest hour: "1,692 of 1,800 blocks", block strip with key, then one row per hour with a small strip and its sentence), Agent actions (log lines), Outside clients, footer (chain line, build hash).

### 2. Operator sign-in `/console` signed out · `console-1280.png`
Pattern: single centred action. "Sign in with the operator wallet"; states: waiting ("Waiting for wallet..."), wrong wallet ("That wallet is not the operator.").

### 3. Operator console `/console` signed in · `console-in-1280.png`
Pattern: app screen, top bar + main panel. Chat: input "Ask about the position or propose a change", Send. A reply can carry a **proposal card**: rows Current / Proposed / Limit / Headroom; states "Needs owner wallet signature", "Working...", "Waiting for wallet...", "Refused", results "Confirmed. The agent picks it up at the next block." / "Rejected." / "Sent. The console updates when the chain event lands."; errors "The vault mandate could not be read.", "Chat is unavailable. Controls still work.". Sample reply: "Widening to ±3% would use 75% of your width limit and cut expected fees by about a third. Confirm?"
**Bold move (app main screen):** the echogram as a strip behind the vault's band readout, "now" at the right edge.

### 4. Vault `/console/vault` · `vault-in-1280.png`
Pattern: dashboard panels in one column. Header line: vault address (mono), status (Active / Paused), value at the reference price. Panels: Band ("No position. Liquidity is out of the pool." when empty), Inventory (in position / idle in vault, WBTC and USDT in $), Fees and impermanent loss ("not tracked yet"), Mandate headroom (bars: Band width "0 of 400 ticks", Notional "$0 of $250", Stop-loss distance; bars animate with transform scaleX, never width), Owner controls (Connect wallet, Pause, Unpause; helper "Connect the owner wallet first."; errors "The connected account is not the vault owner.", "The vault is already paused.", "The vault is not paused."), Stop-loss ("Anyone can call trip(). It only works once value is below the stop-loss threshold.", calldata + Blockscout link).

### 5. Client console `/client` · `client-1280.png` (now an empty state, fixed 12-01)
Pattern: app screen, panels. Empty: "No client mandate yet. The client owner signs one once the terms are published." Populated: Mandate panel (hourly cap, daily cap, payees, terms hash, valid until), Held hours (each with owed amount, the rule that held it, Approve / Reject; results "Approved. The next hourly run pays it once." / "Rejected. It stays paused and nothing is paid."; error "The connected account is not the mandate owner."), Recent payments (hour, status, "QA testnet").

### 6. Run history `/history` · `history-1280.png`
Pattern: data table. Columns Hour (UTC), In band, Owed, Payment, Attestation, Recentres, Pauses. Empty: "No hours have been recorded yet." Candidate home for a longer echogram later.

### 7. 404 · `404-1280.png` (Next default now)
Pattern: centred message + way back. Copy: "Nothing at this depth. Back to the live pool." with one link.

### 8. Small and outside surfaces
- **Logo and wordmark:** custom lettering of "bathom" (lowercase), not plain Martian Mono; a mark built from the echogram (a column of cells or a ping arc). Export layered SVG with separate named paths (the video animates the reveal).
- **README hero** (1280×400): echogram frame + wordmark + the tagline. Bold move: the trace itself.
- **Thumbnail** (DoraHacks BUIDL card; size `unverified`, design at 1200×675 and crop-safe at 16:9 and 1:1): echogram + wordmark, readable at 300px wide.
- **OG / social image** 1200×630.
- **Favicon** set: 16, 32, 180 (apple-touch), 512, plus an SVG.
- **Pitch deck:** a Slides artifact on the same system (D4).

## Asset inventory

| Asset | Surfaces | Sizes | Export |
|---|---|---|---|
| Logo mark + wordmark (lockup, mark alone, wordmark alone) | nav, README, deck, video, OG | vector | layered SVG, named paths; on-ground and on-coral variants |
| Icon set, 20px grid, 2px round stroke: pause, unpause, ping (live), hour paid, hour held, wallet, link-out, copy, check, alert, chevron, close | console, vault, client, history | 20, 16 | SVG, `currentColor` |
| Echogram renderer spec (cells, ramp, axes, pre-mint note, loading skeleton) | hero, console strip, README, thumbnail, OG | fluid | spec + static SVG frames |
| Block strip (1,800 cells) and mini strip (60 segments) | hourly reports, history | fluid | spec |
| Mandate headroom bar | vault, proposal card | fluid | spec |
| Status dot / heartbeat mark (static, no pulse) | status line, footer | 8 | SVG |
| Empty-state marks (no hours, no mandate, no position) built from echo cells | `/`, `/client`, vault | ~64 | SVG |
| 404 art (a single ping arc over an empty trace) | 404 | ~240 | SVG |
| Favicon set | browser | 16/32/180/512 + SVG | PNG + SVG |
| README hero, thumbnail, OG image | GitHub, DoraHacks, socials | above | PNG |

## Motion spec

- Durations and easing as tokens above. Leads: the echogram first, then the status line; sections below do not animate on scroll.
- Data arriving: the newest echogram column fades from 0.6 to 1 (quick); figures update in place, no count-up.
- Toggling With/Without: band cells fade out/in (quick, opacity only).
- The magic moment, frame by frame: (0 ms) hour closes; (0-800 ms) its column brightens 0.6 → 1; (300-500 ms) the report line slides in 8px; (500 ms) the block strip for that hour appears at full opacity; done. Repeated hours run the same, never faster than once per hour.
- Proposal card: appears with a 200ms fade + 8px rise; Confirm → button shows "Working..." then the result line.
- Reduced motion: everything shows its end state; no slides.

## Interaction spec

Every interactive element: rest, hover (primary → `#FFA394`, outlined → ink border), focus-visible (2px `#FFD9CF`, 3px offset), active (`#E5705E`, 1px down), disabled (`#2C4A43` fill, muted text, not-allowed cursor), loading (label becomes "Working..." / "Waiting for wallet..."; no spinner), selected (segmented controls: ink fill + ground text). Feedback within 100ms. Skeletons are content-shaped (echo-0 cells for the echogram, bars for figures). No confirm dialogs: the proposal card is the confirm step. Keyboard: full tab path; Enter sends chat; arrow keys on the slider. Touch targets 44px.

## Polish checklist

- States: empty, first run, loading, partial data (a 24 h echogram with only some hours filled: unfilled columns in echo-0), error, offline, success, very long and very short values (addresses, hashes truncate in the middle with copy).
- Widths 390, 768, 1280, 1920; projector legibility at 1280.
- Optical: aligned baselines, centred icons on the 20px grid, no widows in headlines, changing numbers in Martian Mono.
- Small surfaces: favicon set, OG image, page titles ("Bathom · Live pool" etc.), 404, `::selection`, scrollbars themed (thumb `#2C4A43`, track ground), focus rings, the first frame before data loads.
- Performance: self-hosted fonts with `font-display: swap` and metric-matched fallbacks, no layout shift, assets sized for their slot.
- One system across app, README, video, deck and social images.

## Accessibility floor

Contrast as listed; focus visible on every control; full keyboard path; charts and strips with `role="img"` and plain-language labels; slider `aria-valuetext`; results in `aria-live="polite"`; skip link to the live pool; colour never the only signal (the block strip has a key and text).

## Copy

Use the app's existing copy above and PRODUCT.md's sample copy, unchanged unless noted. Sample lines (label as "Sample" until live):
- Feed: `12:04:10  Recentred to 58,710-59,890 USDT  30-min price moved 0.6%  tx 0x…`
- Report: `14:00-15:00  Depth within 2% held in 1,692 of 1,800 blocks (94%)  Owed 0.94 of 1.00 USDC  HSP payment-safe  tx 0x…`
- Refusal: `15:00-16:00  Market maker paused at 15:02  Depth held in 0 of 1,800 blocks  Paying 0. No order created.`
- Mandate block: `Range 5% wide. Mandate limit is 4%. The vault rejected it (tx 0x…).`
- Stale data: `Pool price is 1.6% off the 30-min average; the limit is 1.5%. Swaps paused until it settles.`
- Headline: "Liquidity for HSKSwap, paid for by the block it was there." Lead: "Our agent keeps WBTC/USDT liquidity within 1% of the 30-minute pool price. Your payment agent pays for it only in the blocks where it sat in the pool."
New strings in this brief (404, pre-mint note, status line) follow the same voice. No lorem ipsum anywhere.

## Technical constraints

- Stack: Next.js 16 App Router, React 19, CSS Modules. Every colour, font, size, spacing, radius, shadow and duration comes from `apps/web/styles/tokens.css` as CSS custom properties (the token names above); components reference tokens only. `npm run check:tokens` fails on raw values.
- Icons render through one `<Icon name>` component; assets land in `apps/web/assets/` with a source note.
- Existing components: Footer, Icon, public/{Live, DepthChart, Lists, OutsideClients}, console/chat/{Chat, ProposalCard, SignIn}, console/vault/{Bar, Controls}, client/Held.
- No icon, illustration or animation libraries. Headless primitives and a chart renderer restyled through tokens are fine. The echogram can be DOM cells, SVG or canvas; design it so either works.
- Data: the echogram's history read is new (D30); until live data exists every public section shows labelled Sample data under the banner (D31).

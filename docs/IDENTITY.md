# IDENTITY

Locked 2026-12-01 at the D2 gate. Owner's pick: **direction C, Echogram**. The reference is the C style tile on the canvas (https://claude.ai/artifact/9ck2evcvN3sAjABEJ1BQ2w#artboard-Echogram). The later page explorations (Kelp, KelpMono, Cobalt, EchoHero) are not the reference; they only supplied the critique fixes listed under Rules.

## Concept

An echo sounder's trace. A boat records depth over time as a painted band. Our echogram plots time on x, price on y and liquidity as one colour ramp, so you can watch the agent's band hold, move and recentre over a day. A judge should feel: *I'm looking at the instrument itself.*

## Colour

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

WCAG 2.x contrast, computed 12-01:

| Pair | Ratio |
|---|---|
| ink on ground | 13.25 |
| ink on surface | 10.80 |
| muted on ground | 6.48 |
| muted on surface | 5.28 |
| coral on ground | 6.35 |
| coral on surface | 5.17 |
| ground on coral (primary button text) | 6.35 |
| ground on hover | 7.94 |
| ground on active | 4.95 |
| focus `#FFD9CF` on ground | 11.69 |
| echo-4 on ground | 11.69 |
| echo-2 on ground | 2.71 (graphic, next to coral) |
| line on ground | 1.58 (decorative only, never a control boundary) |

## Type

| Role | Face | Setting |
|---|---|---|
| Display: headings, hero numbers, logo | **Martian Mono** (Evil Martians, OFL, https://fonts.google.com/specimen/Martian+Mono) | weight 700, `font-stretch: 112.5%`, letter-spacing -0.02em, sentence case |
| Figures that change, logs, hashes, axis labels | Martian Mono | weight 400, `font-stretch: 100%` |
| Text: body, labels, buttons | **Atkinson Hyperlegible Next** (Braille Institute / Applied Design Works, OFL, https://fonts.google.com/specimen/Atkinson+Hyperlegible+Next) | weights 400 and 700 |

Load: `https://fonts.googleapis.com/css2?family=Martian+Mono:wdth,wght@75..112.5,100..800&family=Atkinson+Hyperlegible+Next:wght@400;700&display=swap` (self-host the files at D6 to avoid a font flash).

Scale (px): 13 · 15 · 16 · 20 · 22 · 32 · 50 · 96.

| Token | px | Use |
|---|---|---|
| `--text-xs` | 13 | Build hash, legal only |
| `--text-sm` | 15 | Labels, captions, chart axes and legends (floor for anything on a chart) |
| `--text-md` | 16 | Body |
| `--text-lead` | 20 | Hero lead paragraph |
| `--text-h3` | 22 | Section headings (display face) |
| `--text-h2` | 32 | Key figures in panels (display face) |
| `--text-h1` | `clamp(28px, 3.6vw, 50px)` | Page headline; two lines at 1280 |
| `--text-display` | 96 | Hero number |

Line height 1.5 for text, 1.12-1.15 for display.

## Space, shape, borders

- Spacing (px): 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96.
- Content max width 1280px; side gutter `clamp(16px, 5vw, 80px)`.
- Radius **0** everywhere: square cells, square buttons, square panels.
- Borders: 1.5px for outlined controls (muted); 1px for rules (line). No shadows.

## Motion

Budget: **measured**. Calm, fast, functional; nothing decorative near live data.

| Token | Value | Use |
|---|---|---|
| `--duration-instant` | 100ms | Press, hover |
| `--duration-quick` | 200ms | Toggles, value changes, data arriving |
| `--duration-deliberate` | 320ms | Panels, page changes |
| `--duration-signature` | 800ms | The signature motion only |
| `--ease-out` | `cubic-bezier(0.2, 0, 0, 1)` | Entering |
| `--ease-in` | `cubic-bezier(0.4, 0, 1, 1)` | Leaving |

No springs. Animate only `transform` and `opacity`. Under `prefers-reduced-motion`, show the end state.

**Signature motion:** when an hour closes, its column on the echogram brightens once (opacity 0.6 → 1, 800ms, ease-out) and the hour's report line slides in 8px from the right. It runs once per hour; there are no continuous loops.

## Bold moves (one per surface)

- **Landing hero:** a 24-hour echogram across the full width. Our coral band holds near the price while the rest of the pool sits faint and wide. Until live data exists it shows the labelled Sample trace under the page's "Sample data, not live" banner (D31); the "No band yet" pre-mint state stays only as the fallback when sample data is switched off.
- **App main screen (vault):** the same echogram as a strip behind the vault's band readout, with "now" at the right edge. Console carries no echogram since the 12-01 critique rounds, so chat and the proposal card sit above the fold; its band readout links to Vault for the trace.
- **README header and thumbnail:** a frame of the echogram with the wordmark (detail at D3).

## Art medium and icons

- **Art:** raster traces of real data (the echogram, drawn as square cells with 1px ground gaps, one column per 20 minutes and one row per 0.3% of price), plus sonar arcs. No illustration, stock or library art.
- **Icons:** 20px grid, 2px stroke, round caps and joins, built from arcs and pings (pause, ping, hour paid on the tile). All drawn for this project.

## Rules carried from the critique (12-01)

- Never put `tabular-nums` on Atkinson Hyperlegible Next: it widens the comma and period ("0 . 448%"). Set numbers that change in Martian Mono instead.
- Chart text 15px minimum (projector).
- The hourly block strip is secondary: held blocks in `--echo-2` (dim coral: our depth was there), not-held blocks as empty `--echo-0` cells, so coral only ever means we were there (D31, replaces the 12-01 rule). It carries a key with both counts and is never as loud as the hero.
- Put the status line ("Position · mm-agent · pay-agent") under the hero actions, not in the footer.
- Give every chart `role="img"` and a plain-language label; announce slider results with `aria-live`; theme `::selection` (coral on ground).

## Not this

- **Direction A, Sounding:** cobalt `#1F3BD1` field, Schibsted Grotesk, seabed-profile hero. Too close to the owner's past project Grudge (blue).
- **Direction B, Meter:** light page, magenta `#C8105F`, Young Serif, 1,800-cell hour tape as the hero.
- **The Kelp-plus-Schibsted mix** and the light `#F1F5F2` surface under a dark hero.
- **The field's shared look:** near-black dashboards; yellow, amber or teal accents; Inter plus a mono; heavy condensed caps; a huge ticker number on black; a product mock card under the headline.
- **Past identities:** Grudge (blue dominant hue).
- **Section 4 clusters, especially the nearest one:** near-black with neon and glow. C stays tinted kelp, the coral stays matte, and there is never a glow, scanline, blinking cursor or "terminal" costume.

# Identity directions (Phase D2, 2026-12-01)

Three directions, each built from what Bathom does: it measures depth and pays only for the blocks it was there. All type is OFL on Google Fonts (checked 12-01: css2 endpoint returns 200 for each family). Contrast is WCAG 2.x, computed. Text pairs must be ≥ 4.5 (≥ 3 for large text and graphics).

Variety check: grounds are saturated mid-tone (A), light (B) and tinted dark (C). Dominant hues are cobalt 228°, magenta 334° and kelp green 166°. Type genres are grotesk sans (A), serif display (B) and monospace display (C). None is near-black + neon, cream + italic serif, broadsheet, or neobrutalist. None uses the field's yellow/amber, teal-on-black, Inter, or heavy condensed caps.

---

## A. Sounding

**Concept.** A hydrographic survey: depth is measured from the waterline down. The pool's liquidity-by-price chart is drawn as a seabed profile hanging below the current price, and our band is the deep channel the agent keeps dredged. A judge feels: *this team measured the thing and can show it.*

**Palette** (area split: ground 55 / surface 35 / ink 7 / accent 3)

| Token | Hex | Role | Text contrast |
|---|---|---|---|
| ground | `#1F3BD1` | Cobalt field: hero, public view, the depth readout | white 8.06, muted `#C9D3FF` 5.47 |
| surface | `#F3F5FF` | Console panels, tables, dense data | ink 16.44, muted `#4A5486` 6.65 |
| ink | `#0B1240` | Text on surface; primary buttons | white on ink 17.88 |
| primary (on field) | `#FFFFFF` | Text and the seabed line on cobalt | 8.06 |
| accent | `#FFB59E` | Our band / "in band" only (the one coloured variable) | on cobalt 4.74, ink on accent 10.52 |

**Type.** Display: Schibsted Grotesk 800 (Schibsted Media / Bakken & Bæck, OFL, https://fonts.google.com/specimen/Schibsted+Grotesk). Text: Schibsted Grotesk 400/500. Figures and hashes: Spline Sans Mono 400/500 (Spline Design, OFL, https://fonts.google.com/specimen/Spline+Sans+Mono). Scale 14 / 16 / 24 / 40 / 72 / 120, weights 400 and 800.

**Bold moves.** Landing hero: the live liquidity-by-price chart turned upside down into a seabed profile filling the lower half of the cobalt field, with the price as the waterline and our band as a coral channel. App main screen: the depth-within-2% number at 120 px in white on a cobalt band across the top of the console, and everything below it on the light surface.

**Art medium and icons.** Flat vector lines drawn from real data (contours, profiles, sounding ticks). No illustration. Icons: 20 px grid, 1.5 px stroke, square caps and joins, built from horizontal rules and ticks like a lead line's marks.

**Motion.** Measured, 120-240 ms, ease-out `cubic-bezier(0.2, 0, 0, 1)`. Signature: when an hour closes, the channel under the waterline fills from the seabed up (scaleY) to the held share, then the owed amount appears beside it.

**Why it wins the first glance.** It's the only saturated blue field in a black-or-white field, and the art is the product's own live chart.

---

## B. Meter

**Concept.** A utility meter for liquidity. Every hour is a tape of 1,800 cells, one per block, and a cell is inked only if the depth was there. The bill is the count. A judge feels: *I can see exactly what was paid for.*

**Palette** (ground 55 / surface 15 / primary 25 / ink 5)

| Token | Hex | Role | Text contrast |
|---|---|---|---|
| ground | `#F6F6F8` | Cool off-white page (not cream) | ink 17.39, muted `#635C6B` 5.94 |
| surface | `#FFFFFF` | Cards, tables | ink 18.77 |
| ink | `#14101A` | Text, rules | |
| primary | `#C8105F` | Magenta: held cells, the hero tape, primary buttons | white on it 5.68, as text on ground 5.27 |
| empty cell | `#E6DDE5` | Blocks not held (background; meaning is carried by magenta + the count) | 1.23 (non-text, decorative) |

**Type.** Display: Young Serif 400 (Bastien Sozeau, OFL, https://fonts.google.com/specimen/Young+Serif), a heavy old-style face used big. Text: Hanken Grotesk 400/600 (Alfredo Marco Pradil, OFL, https://fonts.google.com/specimen/Hanken+Grotesk) with tabular figures. Hashes: Red Hat Mono 400 (Red Hat / MCKL, OFL, https://fonts.google.com/specimen/Red+Hat+Mono). Scale 14 / 16 / 22 / 36 / 64 / 112.

**Bold moves.** Landing hero: the current hour's tape (1,800 magenta cells in a full-width block) under one serif line, "Depth held in 1,692 of 1,800 blocks." App main screen: the same tape as a strip at the top of the client and console views, live for the current hour.

**Art medium and icons.** Grids of cells, all data-driven. Icons: 16 px grid, solid fills built from 2 px modules (cells), square corners.

**Motion.** Measured, 100-200 ms, ease-out. Signature: when the hour closes, the tape's cells resolve left to right in a fast 600 ms sweep, then the owed amount ticks once to its final value.

**Why it wins the first glance.** It's the only magenta in the field, and the hero literally shows the claim: paid by the block.

---

## C. Echogram

**Concept.** An echo sounder's trace: the boat records depth over time as a painted band. Our echogram plots blocks on x, price on y, and liquidity as one colour ramp, so you can see the agent's band hold, move and recentre over a day. A judge feels: *I'm looking at the instrument itself.*

**Palette** (ground 70 / surface 15 / echo ramp 12 / ink 3)

| Token | Hex | Role | Text contrast |
|---|---|---|---|
| ground | `#0E2A24` | Deep kelp green (tinted dark, not near-black) | ink `#E8F1EC` 13.25, muted `#93AFA5` 6.48 |
| surface | `#173A32` | Panels | ink 10.80 |
| ink | `#E8F1EC` | Text | |
| primary | `#FF8370` | Coral: the echo's strong return, our band, primary buttons | on ground 6.35, ground on coral 6.35 |
| echo ramp | `#2C4A43` → `#FF8370` → `#FFD9CF` | Liquidity intensity only | pale end 11.69 |

**Type.** Display: Martian Mono 700, width 112-125 (Evil Martians, OFL, https://fonts.google.com/specimen/Martian+Mono), a wide mono used as display. Text: Atkinson Hyperlegible Next 400/700 (Braille Institute / Applied Design Works, OFL, https://fonts.google.com/specimen/Atkinson+Hyperlegible+Next). Scale 13 / 15 / 20 / 32 / 56 / 96.

**Bold moves.** Landing hero: a 24-hour echogram of the real pool across the full width, with our coral band visibly holding near the price while the rest of the pool sits faint and wide. App main screen: the same echogram as a strip behind the vault's band readout, with "now" at the right edge.

**Art medium and icons.** Raster heat traces of real data (canvas), plus sonar arcs. Icons: 20 px grid, 2 px stroke, round caps, built from arcs and pings.

**Motion.** Measured, 120-220 ms, ease-out. Signature: when an hour closes, its column on the echogram brightens once (opacity 0.6 → 1, 800 ms) and the report line slides in beside it. No continuous loops.

**Why it wins the first glance.** No trading dashboard shows liquidity as an echogram. Risk: a dark ground sits closer to the field's dark dashboards than A or B do.

---

## Exploration after the gate (12-01, not locked)

Owner feedback: A's cobalt is too close to a past project (Grudge, blue); C's coral accent "looks unique and expensive". So the default build is A's concept and type on C's colours, with B's hour tape as the hourly-report graphic. Artboard "Kelp" on the style-tiles canvas is a full `/` page in that look. It's fluid, and the With/Without toggle and size slider work.

| Token | Hex | Role | Contrast |
|---|---|---|---|
| field | `#143A31` | Hero and nav (kelp) | ink `#E8F1EC` 10.85, muted `#9FBDB2` 6.19, coral 5.20 |
| surface | `#F1F5F2` | Page below the hero (cool green-white, not cream) | ink `#0E2A24` 13.88, muted `#4B6159` 6.05 |
| coral | `#FF8370` | Our band on the field, primary buttons on the field | kelp ink on coral 6.35 |
| deep coral | `#C9442F` | Held cells and band on light surfaces (fills only; text on surface is 4.39, so no text) | white on it 4.83, on surface 4.39 (graphic ≥ 3) |
| other liquidity | `#4E7D70` on field, empty cell `#D3DDD7` on surface | Secondary, carried by the legend | |

Open: the type (A's Schibsted Grotesk) vs C's Martian Mono display, which also shaped C's look.

**Recommendation at the gate:** A. The cobalt field reads from the back of a room, the art is the existing chart (T50) with a flip, and the light console surface keeps the dense operator screens easy. B is the strongest single image for the magic moment; its tape could join A as the hour-report graphic if you want to mix them.

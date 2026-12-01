---
name: Bathom
description: An echo sounder's trace for a market-making agent; dark kelp ground, one coral variable, square cells.
colors:
  ground: "#0e2a24"
  surface: "#173a32"
  ink: "#e8f1ec"
  muted: "#93afa5"
  primary: "#ff8370"
  primary-hover: "#ffa394"
  primary-active: "#e5705e"
  focus: "#ffd9cf"
  line: "#2c4a43"
  disabled-bg: "#2c4a43"
  echo-0: "#143530"
  echo-1: "#2c4a43"
  echo-2: "#8e5a50"
  echo-3: "#ff8370"
  echo-4: "#ffd9cf"
typography:
  display:
    fontFamily: "Martian Mono, ui-monospace, monospace"
    fontSize: "clamp(28px, 3.6vw, 50px)"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "-0.02em"
  hero-figure:
    fontFamily: "Martian Mono, ui-monospace, monospace"
    fontSize: "clamp(32px, 4vw, 56px)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  figure:
    fontFamily: "Martian Mono, ui-monospace, monospace"
    fontSize: "32px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  section:
    fontFamily: "Martian Mono, ui-monospace, monospace"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "-0.02em"
  lead:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "20px"
    lineHeight: 1.5
  body:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.5
  mono:
    fontFamily: "Martian Mono, ui-monospace, monospace"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.5
  legal:
    fontFamily: "Martian Mono, ui-monospace, monospace"
    fontSize: "13px"
    lineHeight: 1.5
rounded:
  none: "0"
spacing:
  1: "4px"
  2: "8px"
  3: "12px"
  4: "16px"
  5: "24px"
  6: "32px"
  7: "48px"
  8: "64px"
  9: "96px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.ground}"
    rounded: "{rounded.none}"
    padding: "0 24px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-primary-active:
    backgroundColor: "{colors.primary-active}"
  button-primary-disabled:
    backgroundColor: "{colors.disabled-bg}"
    textColor: "{colors.muted}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "0 24px"
    height: "44px"
  segment-pressed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.ground}"
    height: "44px"
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "24px"
---

# Design System: Bathom

Recorded from the D6 build (branch `design/D6`) on 2026-12-02. Tokens live in `apps/web/styles/tokens.css`; this file describes them, the frontmatter is normative.

## Overview

**Creative North Star: "The Echogram"**

An echo sounder's trace: time across, price up, liquidity as one colour ramp, drawn as square cells. The product's claim (liquidity metered block by block) is shown as the instrument itself, not a dashboard around it. Dark throughout, tinted kelp rather than near-black, with a single coral that stands for our liquidity and nothing else.

Density is calm and numerate. Panels are flat tonal blocks, borders are hairlines, corners are square, and nothing glows. Conventional layouts (header, one column of sections, panels in a grid) carry the surface; identity sits in colour, type and the echogram.

**Key Characteristics:**
- Dark kelp ground, flat tonal layering, no shadows, radius 0.
- One variable carries colour: coral.
- Martian Mono for display and changing figures, Atkinson Hyperlegible Next for text.
- Every value comes from tokens; components hold no raw colour.

## Colors

Kelp ground and surface, pale mint ink, muted sage secondary text, and one matte coral with a pale-coral focus ring.

### Primary
- **Coral** (`primary`): our band, our liquidity, the primary action. Used for the primary button fill, the "on" status dot and active vault dot, the depth slider accent, `::selection`, link hover, and echogram level 3.
- **Coral hover** (`primary-hover`) and **Coral pressed** (`primary-active`): primary button states only.
- **Focus peach** (`focus`): focus ring only; also echogram level 4.

### Neutral
- **Deep kelp** (`ground`): page ground, text on coral, input fill.
- **Kelp surface** (`surface`): panels, banner, current-page header button, waiting cell.
- **Mint ink** (`ink`): text, the pressed segment fill, the inverse of ground.
- **Sage muted** (`muted`): secondary text, axis labels, control borders (1.5px), placeholders, disabled text.
- **Hairline** (`line`): dividers and the header/footer rules; non-interactive only. `disabled-bg` shares its value.
- **Echo ramp** (`echo-0` to `echo-4`): no liquidity, other liquidity, band edge, band, band centre.

### Named Rules
**The One Variable Rule.** Coral means our band, our liquidity or the primary action. Nothing else is coral: not decoration, not other agents, not warnings.

**The Held-Is-Dim Rule.** In the hourly block bar, blocks where our depth was present use `echo-2` (dim coral), absent blocks use `echo-0`. Full coral stays on the main trace.

**The Line Is Not A Control Rule.** `line` (1.58:1 on ground) never bounds an interactive control; controls use `muted` or `ink`.

Contrast pairs (WCAG 2.x, computed in `docs/IDENTITY.md` on 12-01; not recomputed here, unverified in this pass): ink/ground 13.25, ink/surface 10.80, muted/ground 6.48, muted/surface 5.28, coral/ground 6.35, coral/surface 5.17, ground/coral 6.35, ground/hover 7.94, ground/pressed 4.95, focus/ground 11.69, echo-2/ground 2.71 (graphic only), line/ground 1.58 (decorative only).

## Typography

**Display and mono:** Martian Mono (variable, width axis only, loaded by `next/font` in `app/layout.tsx`), fallback `ui-monospace, monospace`.
**Text:** Atkinson Hyperlegible Next, weights 400 and 700, fallback `system-ui, sans-serif`.

**Character:** a wide, stretched mono (`font-stretch: 112.5%`, letter-spacing -0.02em) for headings and key figures against a highly legible humanist text face. Both are self-hosted at build time.

### Hierarchy
- **Page headline** (display 700, `clamp(28px, 3.6vw, 50px)`, 1.12): `h1`.
- **Hero figure** (700, `clamp(32px, 4vw, 56px)`, 1.05): the landing proof number.
- **Key figure** (700, 32px, 1.15): numbers in panels (`.figure`), 404 title.
- **Section heading** (700, 22px, 1.12): `h2` and the no-position message.
- **Sub-heading** (Atkinson, 17px): `h3`, no stretch, no tracking.
- **Lead** (20px): hero lead, results, intro lines.
- **Body** (400, 16px, 1.5): default; `text-wrap: pretty` on paragraphs; text measure `760px` (`--size-text-max`).
- **Label** (700, 15px): buttons at small size, section titles inside panels, legends.
- **Mono** (400, 15px): hashes, axis labels, logs, changing figures, the signed-in address.
- **Legal** (13px mono): footer build hash, `kbd`.

Scale in px: 13, 15, 16, 17, 20, 22, 32, clamp 50, clamp 56. `--text-display` (96px) is defined but no code uses it.

### Named Rules
**The Numbers Are Mono Rule.** Figures that change are set in Martian Mono. Never apply `tabular-nums` to Atkinson (it widens the comma and period).

**The 15px Floor Rule.** Chart text, axes and legends are at least 15px (`--text-sm`).

## Layout

Single-column content inside `main`: max width 1440px (`--size-content-max`), centred, side gutter `clamp(16px, 5vw, 80px)`, top padding 32px, bottom 64px. Header and footer use the same width and gutter. Spacing is a 4px-based scale (4, 8, 12, 16, 24, 32, 48, 64, 96); panel gap 16px, panel padding 24px, hairline gap between echogram cells 1px.

Breakpoints are em-based `max-width` queries; the build is desktop-first:
- `40em` (640px): header nav wraps to its own full-width row; echogram hides older columns and shows the phone x-label (newest 24 columns by default); chat and key-value grids reduce.
- `50em` (800px): glossary grid collapses to one column; public page grids stack.
- `56.25em` (900px): vault panels and client layout go to one column.
- `68.75em` (1100px): history table layout changes.

Content measure is capped by `--size-text-max` (760px) for prose and glossary. Some component widths are raw rem values not in tokens: `74rem` hero text, `42rem` lead, `34rem` proof note, `20rem` slider basis, `13.75rem` history search, `1.125rem` proof note size (departures, not canonized).

## Elevation & Depth

Flat and tonal. There are no shadows, glows or blurs anywhere in the build (no `box-shadow` or `text-shadow` found). Depth is `ground` against `surface` panels, 1px `line` rules, and 1.5px `muted` outlines on controls. The skip link and the focus ring are the only elements that sit "above" the page.

## Shapes

Radius is 0 everywhere (`--radius: 0`): square buttons, panels, inputs, swatches (12px squares), dots (8px squares) and echogram cells. Borders: 1.5px `muted` on outlined controls and inputs (`--border-control`), 1px for rules, bars and dashed "waiting" cells (`--border-rule`). Segmented toggles share borders (no left border on the second and later segments). Icons are drawn on a 20-unit grid, 2px stroke, round caps and joins, rendered by one `<Icon name>` component at 20px or 16px: alert, check, chevron, close, copy, hour-held, hour-paid, link-out, minus, pause, ping, plus, unpause, wallet.

## Components

### Buttons
- **Shape:** square, minimum height 44px (48px `large`), padding 0 24px (0 16px `small`, 15px text), 700 Atkinson 16px.
- **Primary:** coral fill, ground text, no border. Hover `primary-hover`; pressed `primary-active` plus 1px down; disabled `disabled-bg` fill with `muted` text.
- **Outline:** transparent, ink text, 1.5px `muted` border; hover border goes `ink`; pressed 1px down; disabled `line` border and `muted` text.
- **Header call-to-action:** same outline look at 15px; current page gets `ink` border and `surface` fill.
- Colour transitions 100ms ease-out. Hover rules use `:not(:disabled)`.

### Segmented toggle
- `.segs` group of `.seg` buttons, 44px tall, 1.5px `muted` border; `aria-pressed="true"` inverts to ink fill with ground text; disabled uses `line` border.

### Panel
- `surface` fill, 24px padding, 16px vertical gap, no border, no radius. Holds key figures (`.figure`), stamps (15px muted) and legends.

### Inputs
- History search: 44px, ground fill, ink text, 1.5px `muted` border, 15px mono, placeholder `muted`; focus-visible is the global ring; disabled cursor `not-allowed`. Depth slider: 44px high, coral `accent-color`. Chat input uses a 1.5px `muted` border (a `line` border on one wrapper, see departures).

### Navigation
- Header: logo left (height 22px image), tabs in `muted`, hover and current page `ink` with a 2px ink underline, tab minimum width 44px, 1px `line` rule under the header. Wraps to a second full-width row at 40em. Footer: 1px `line` rule above, 15px muted text, build hash in 13px mono. A skip link ("Skip to content") sits off-screen and drops to 12px from top on focus (coral fill).

### Glossary term, copy hash, disclosure
- **Term:** inherits colour, dotted underline, `cursor: help`, opens the page glossary.
- **Hash:** mono 15px, dotted `muted` underline that turns solid on hover, copy icon in `muted`, 12px vertical padding for the target.
- **Details:** summary 44px tall, chevron icon rotates 90deg over 200ms; `.gloss` is a two-column definition grid (max-content + 1fr) that collapses at 50em.
- **Sample banner:** `surface` strip, centred 15px text, gutter padding.

### Echogram (signature component)
Time across, price up, level 0 to 4 mapped to `echo-0..4`. See "Echogram art rules".

### Status dots and legend
- 8px square dot: `ink` when off, coral when on (our agent seen or vault active), `muted` when the vault is paused. 12px square swatches in legends. Role `status` or `alert` on live results.

### States in force
Loading uses a 32px-high `echo-0` skeleton bar. Empty, error and retry states are text plus an outline button; pre-mint states are shown in `docs/design/build/*.png`. Waiting-for-approval cells are `surface` with a 1px dashed `ink` outline.

## Motion

Tokens: instant 100ms (hover, press), quick 200ms (chevron rotation, chat and proposal card entrance), deliberate 320ms (delay before signature), signature 800ms. Easing: `ease-out cubic-bezier(0.2, 0, 0, 1)` for entering, `ease-in cubic-bezier(0.4, 0, 1, 1)` defined (no use found in CSS).

Only `transform` and `opacity` animate, plus colour and border-colour on hover. Vault bar fill transitions `transform` over 200ms.

**Signature motion (as built):** the newest echogram column fades from opacity 0.6 to 1 over 800ms, ease-out, after a 320ms delay, once on load. The hour-close trigger and the 8px slide-in of the report line from the right, specified in `docs/IDENTITY.md`, are not in the code (unverified whether handled elsewhere; no match found). The nearest built analogue is `rise` (opacity 0 to 1, 8px up, 200ms) on chat messages and the proposal card.

**Reduced motion:** a global rule in `tokens.css` sets animation and transition durations to 0.01ms; the vault bar fill also sets `transition: none`.

## Accessibility

- **Focus:** `:focus-visible` is a 2px `focus` (#ffd9cf) outline with 3px offset on every element; the history search repeats it.
- **Targets:** interactive minimum 44px (`--size-target`), 48px for large buttons; hash and tabs get padding to meet it.
- **Contrast pairs:** see Colors; ink, muted, coral and ground-on-coral pass 4.5:1 per the recorded values (unverified in this pass).
- **Reduced motion:** see Motion.
- **Semantics:** echogram grid is `role="img"` with a plain-language `aria-label`, axis labels `aria-hidden`; icons are `aria-hidden`; chat help text is `aria-live="polite"`; results use `role="status"` or `role="alert"`; skip link first in `body`; `html lang="en"`; `color-scheme: dark`.

## Echogram art rules

- Square cells (`aspect-ratio` 1, or 2 for a short strip), 1px gap showing ground, radius 0.
- One column per 20 minutes, one row per 0.3% of price, top row is the highest price (column and row mapping from `docs/IDENTITY.md`; computed in data code, unverified here).
- Ramp: `echo-0` none, `echo-1` other full-range liquidity, `echo-2` band edge, `echo-3` band, `echo-4` band centre.
- Y axis (80px column, right-aligned) and x axis are 15px mono `muted`; y labels top, middle, bottom; x labels start, end (phone start variant).
- On phones only the newest 24 columns remain.
- Always give `label` text; newest column carries the signature fade.
- Legends use 12px squares in `echo-3` ("our band") and `echo-1` ("other liquidity"). Sample data is labelled under the "Sample data, not live" banner.
- Art is raster-like traces plus the drawn icon set; no illustration, stock or library art.

## Do's and Don'ts

### Do:
- **Do** take every colour, size, space, border and duration from `tokens.css`.
- **Do** keep coral for our band, our liquidity and the primary action.
- **Do** use `muted` or `ink` for control borders, 1.5px; `line` for rules only.
- **Do** keep targets at 44px and show the focus ring on every control.
- **Do** set changing figures in Martian Mono and body text in Atkinson.
- **Do** put limits before results and mark unverified claims as such.

### Don't:
- **Don't** add shadows, glows, blurs, gradients, scanlines or rounded corners.
- **Don't** introduce a second accent hue or a light surface.
- **Don't** use coral for status, warnings or other agents' liquidity.
- **Don't** use `tabular-nums` on Atkinson, or chart text under 15px.
- **Don't** add icons from a library; extend the drawn `Icon` set on the 20-unit grid.
- **Don't** add continuous loops or decorative motion near live data.

## Departures from `docs/IDENTITY.md`

- Content max width is 1440px in code; IDENTITY says 1280px.
- Added tokens not in IDENTITY: `--text-h4` (17px), `--text-hero` (clamp 32 to 56px), `--size-*` set, `--underline-offset*`, `--border-*`, `--focus-ring-*`. `--text-display` (96px) exists but is unused.
- `h2` renders at `--text-h3` (22px); `--text-h2` (32px) is used only for `.figure` and the 404 title.
- Martian Mono loads only the width axis through `next/font`; weight 700 on display relies on the variable file's default axis (unverified in a browser).
- Signature motion: only the on-load column fade is built; hour-close trigger and 8px report-line slide are absent.
- IDENTITY says the console carries no echogram and the vault carries it as a strip; not re-verified in this pass.
- Raw rem widths (see Layout) and an inline-style `echo-*` background on legend swatches and the hourly bar bypass pure class-based tokens (they still reference tokens).

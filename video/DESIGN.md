# DESIGN: Bathom demo video

From the `:root` custom properties in `index.html` (IDENTITY tokens and VIDEO-BRIEF override the HyperFrames guide's defaults).

## Colour

| Token | Value | Use |
|---|---|---|
| `--bg` | `#0E2A24` | ground; plates at 85% (`--plate`), the end card at 92% |
| `--surface` | `#173A32` | the hour-row panel |
| `--line` | `#2C4A43` | 1 px inset border, the not-held key swatch outline |
| `--ink` | `#E8F1EC` | text, annotations, leaders, price line, cursor, click mark |
| `--muted` | `#93AFA5` | secondary figures, caption words that aren't active |
| `--accent` | `#FF8370` | coral: our band, our liquidity, the primary action. Here: band cells and the "our band" note in scene 4 |
| `--echo-0` … `--echo-4` | `#143530 → #2C4A43 → #8E5A50 → #FF8370 → #FFD9CF` | the echo ramp, as discrete cells |
| hour strip | held `#8E5A50` (echo-2), not held `#143530` (echo-0), always with a key | D31 |

## Type

| Role | Face |
|---|---|
| Display | Martian Mono 700, `font-stretch: 112.5%`, -0.02em ("$90k", hour labels, scope line, end-card line) |
| Figures, hashes | Martian Mono 400 (0.442% / 0.333%, 401 > 400, 1,027 / 1,800, $0.57, tx hashes, URLs) |
| Text | Atkinson Hyperlegible Next 400/700 (annotations, labels, captions); no tabular-nums |

## Motion

| Token | Value | Use here |
|---|---|---|
| `--v-instant` | 100 ms | a number lands; text leaves (`power2.in`) |
| `--v-quick` | 200 ms | text enters 8 px up (`power3.out`); focus pull and restore |
| `--v-deliberate` | 320 ms | the click mark (for Claude Code) |
| `--v-camera` | 700 ms, `power2.inOut` | push-ins (≤ 1.35, one per shot), pans (≤ 571 px/s), the scene 6 inset push |
| `--v-signature` | 800 ms | the hour row brightening 0.6 → 1, the strip fill (24 frames, ≤ 48 cells a frame), the with-Bathom figure, a new trace column |

No springs, no overshoot, no glow, grain, gradient, shadow or blur, radius 0. Transform and opacity only. No shader transitions: hard cuts, plus the two match cuts (the hook trace → reveal B; the 12:00 hour row held in place across 8 → 9 and replaced by 13:00 in 10, with the trace carried from 13 into the end card).

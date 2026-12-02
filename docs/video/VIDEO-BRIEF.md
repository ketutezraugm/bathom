# VIDEO-BRIEF

Phase V3, 2026-12-02. The motion language for the Bathom demo video. It extends `docs/IDENTITY.md`; where the two disagree, IDENTITY wins for colour, type and the "Not this" list, and this file wins for video timing. Script: `docs/video/SCRIPT.md` (approved). Claude Design designs every frame from this brief; Claude Code only places footage and audio, tunes timing, and adds captions in the drawn style.

## 1. Locked inputs

- **World:** an echo sounder's trace. Time runs on x, price on y, liquidity is one colour ramp drawn as square cells with 1 px ground gaps. The viewer should feel they are looking at the instrument itself.
- **Colour (exact):**
  - ground `#0E2A24`, surface `#173A32`, line `#2C4A43`
  - ink `#E8F1EC` (text and logo letters), muted `#93AFA5`
  - hourly block strip (D31, overrides the design system README's older rule): held blocks `#8E5A50` (echo-2, "our depth was there"), not-held blocks `#143530` (echo-0), always with a key
  - coral `#FF8370`, the only colour variable. Coral means our band, our liquidity and the primary action. Nothing else.
  - echo ramp `#143530 → #2C4A43 → #8E5A50 → #FF8370 → #FFD9CF` (echo-0 to echo-4)
- **Type:**
  - Martian Mono: 700 at `font-stretch: 112.5%` with -0.02em tracking for display; 400 at 100% for figures, hashes and logs.
  - Atkinson Hyperlegible Next 400/700 for text.
  - No `tabular-nums` on Atkinson.
  - Load: `https://fonts.googleapis.com/css2?family=Martian+Mono:wdth,wght@75..112.5,100..800&family=Atkinson+Hyperlegible+Next:wght@400;700&display=swap`
- **Shape:** radius 0 everywhere. Hairlines are 1 px `#2C4A43`, decorative only.
- **Logo:**
  - `lockup-on-ground.svg` (439×76, shown at 2× = 878×152): a mark plus a cell-lettered wordmark on a 7-row grid of 10 px cells with 1 px gaps.
  - The mark is one echogram column at a strong return. Its cells are `mark-1`…`mark-7`, coloured echo-1, echo-2, coral, echo-4, coral, echo-2, echo-1.
  - Each letter cell is `<letter>-<row>-<col>` inside `letter-b`, `letter-a`, `letter-t`, `letter-h`, `letter-o`, `letter-m`. Every cell can be animated on its own.
- **Pins:**
  - `gsap@3.15.0`
  - `@hyperframes/core@0.8.206` (`dist/hyperframe.runtime.iife.js`)
  - `@hyperframes/player@0.8.206` (`dist/hyperframes-player.js`)
  - A `<video>` is always a direct child of the root.
- **Format:** 1920×1080, 30 fps, 2:10 (130 s).

## 2. Video motion tokens

The video may move more than the app, but with the same character: calm, exact, nothing decorative near live data.

| Token | Value | Use |
|---|---|---|
| `--v-instant` | 100 ms (3 f) | click mark appears, a number lands |
| `--v-quick` | 200 ms (6 f) | text in/out, focus dim |
| `--v-deliberate` | 320 ms (10 f) | panels, inset frames |
| `--v-camera` | 700 ms (21 f) | push-ins and pans on footage |
| `--v-signature` | 800 ms (24 f) | hour column brightening (0.6 → 1) and the strip fill |
| `--ease-out` | `cubic-bezier(0.2, 0, 0, 1)` (GSAP `power3.out`) | entering |
| `--ease-in` | `cubic-bezier(0.4, 0, 1, 1)` (GSAP `power2.in`) | leaving |
| `--ease-camera` | `cubic-bezier(0.65, 0, 0.35, 1)` (GSAP `power2.inOut`) | camera only |

- No springs, no bounce, no `back.out`, no elastic.
- Animate transform and opacity only.
- Stagger cells at 1-2 frames, never more than 60 cells at once.
- Never move everything at once with the same ease.
- A static hold lasts at most 4 s, and each hold has one live element: a number landing, a strip filling, the cursor.

## 3. Logo reveal (0:03.5-0:06.5, 90 frames)

**Clichés we refuse:**
- particles assembling, liquid splash, smoke
- glitch or RGB split
- a light sweep across the wordmark
- a 3D spin
- stroke-draw-then-fill on its own
- a pixelate-to-sharp "resolution" trick

Each concept below works from how the logo is built: one echogram column plus cell letters. They differ in mechanism. All three end on the same frame: the lockup centred on ground at 2×, held at least 12 frames (0.4 s).

**A. Ping** (the mark builds itself)
- **Idea:** one sonar ping travels down the mark's column. Its cells light top to bottom in ramp order, so the return peaks at the centre (`mark-4`, `#FFD9CF`). The word then arrives letter by letter, each letter's cells filling by depth row, top to bottom.
- **Timing at 30 fps:**
  - f0-5: a single 2 px ping arc (from the icon set's ping) expands 0 → 48 px and fades.
  - f4-25: `mark-1`…`mark-7` go opacity 0 → 1, 3 frames apart.
  - f26-70: the six letters, 7 frames apart. Each letter's cells by row, 1 frame per row, opacity 0 → 1 with `--ease-out`.
  - f70-90: hold.
- **Sound:** one dry sonar ping at f0, and nothing else until the hold.
- **End frame:** the lockup.

**B. Collapse** (the instrument collapses into the mark)
- **Idea:** a match cut from scene 1. The full-screen 24-hour echogram (72 columns) slides into a single column at the left, because the mark is one column of that trace. The wordmark's cells then step out to its right, row by row, bottom up, like depth rows filling.
- **Timing:**
  - f0-18: the field's columns translate left and close their gaps (transform only; columns overlap, outer ones fade). `--ease-in`.
  - f18-24: one column remains and settles into the mark's colours.
  - f24-66: the letters' cells, bottom row first, 1 frame per row, letters 2 frames apart.
  - f66-90: hold.
- **Sound:** a low descending tone across f0-18, then a ping on f24.
- **End frame:** the lockup.

**C. Trace** (the world's material forms it)
- **Idea:** an echogram scrolls in from the right edge, which is "now" in our instrument. The wordmark's cells are strong returns inside the trace. When the trace stops, the faint other-liquidity cells fade, leaving only the lockup.
- **Timing:**
  - f0-45: the trace translates right to left at constant speed, with no ease. Letter cells are echo-4, the background cells echo-1/echo-0.
  - f45-51: the scroll stops.
  - f51-72: background cells fade to 0, 1 frame apart by column.
  - f72-90: hold.
- **Sound:** a soft continuous sounder tick, one per column, that stops with the scroll; then silence.
- **End frame:** the lockup.

## 4. Transition grammar

- **Hard cut on the beat:** the default, about 90% of cuts.
- **Match cut, echogram:** scene 1's designed trace and the `/` hero footage in scenes 3-4 are the same 24 h trace, so the cut keeps the trace in place and swaps only what surrounds it. This is also used from scene 13 into the end card.
- **Shared element, hour row:** in scene 8 the 12:00 UTC row stays on screen while scene 9's HSP status cuts in around it. In scene 10, the 13:00 row replaces it in the same position.
- **Inset push:** footage scales from an inset (86%, on ground, 1 px line border) to full frame over `--v-camera`, used when annotations leave.
- **Shader moments:** none planned. At most one is allowed, at the energy shift into scene 10 (the paused hour), recoloured to the ramp, only if Claude Design argues for it. The logo reveal does not use one.

## 5. Virtual camera on footage

- **Push-in:** scale 1.0 → at most 1.35 toward the action, over `--v-camera` with `--ease-camera`. At most one push per shot.
- **Pan:** follows the cursor at no more than 900 px/s, with `--ease-camera`.
- **Focus pull:** dim everything but the target to opacity 0.35 over `--v-quick`, the target unchanged. Restore over `--v-quick`.
- **Never:** Ken Burns drift on a still, rotation, or a dolly zoom.

## 6. Designed cursor and click mark

Claude Design draws an original cursor: an ink arrow in a 20 px grid with a 2 px stroke and a ground outline, so it reads on every surface.

The click mark is the icon set's ping arc: 0 → 28 px over `--v-deliberate`, opacity 1 → 0, ink, never coral unless the click is the primary action.

Both are driven by `<shot>.actions.json` (t, x, y, event) from the V4 capture.

## 7. Type in motion and captions

- **On-screen text beats:**
  - Seven words at most.
  - Enter: opacity 0 → 1 with translateY 8 → 0 px over `--v-quick`, `--ease-out`. Leave: opacity → 0 over `--v-instant`, `--ease-in`.
  - Numbers that change are set in Martian Mono 400 and land with no count-up.
  - The one exception is the with-Bathom figure in scene 4: it changes once, old value to new, in `--v-signature`.
- **Captions (burned in), drawn by Claude Design within these limits:**
  - Atkinson Hyperlegible Next 700, 40 px, at most 2 lines of 42 characters, centred, 72 px above the bottom edge.
  - A ground plate at 85% opacity, radius 0.
  - Active word in ink, the others in muted. Never coral.
  - Captions sit above any lower-third annotation and never cover the number being talked about.
  - They follow the VO from `npx hyperframes transcribe`, checked against SCRIPT.md.

## 8. Texture and effects

- **Allowed:** the echogram cell grid and sonar ping arcs.
- **Never:**
  - glow, bloom, film grain, scanlines, chromatic aberration, light leaks, lens flares, vignettes
  - a blinking cursor or terminal costume
  - gradients (other than the ramp, drawn as discrete cells)

## 9. Rhythm and cut list

Beat grid: **96 BPM** (beat 0.625 s, bar 2.5 s), a placeholder until V6 picks the track. V6 re-snaps the grid to the chosen track's tempo and keeps the cut order.

| Cut | Time | Beat | Into scene |
|---|---|---|---|
| 1 | 0:00.000 | 0 | 1 Hook trace |
| 2 | 0:03.750 | 6 | 2 Logo reveal |
| 3 | 0:06.875 | 11 | 3 Hero, without |
| 4 | 0:13.125 | 21 | 4 Band in, with |
| 5 | 0:24.375 | 39 | 5 Recentre |
| 6 | 0:33.750 | 54 | 6 Mandate refusal |
| 7 | 0:46.250 | 74 | 7 Terms and client mandate |
| 8 | 0:58.125 | 93 | 8 Hour strip 1,027/1,800 |
| 9 | 1:11.875 | 115 | 9 HSP payment-safe |
| 10 | 1:21.875 | 131 | 10 Zero hour |
| 11 | 1:33.750 | 150 | 11 Verify |
| 12 | 1:46.250 | 170 | 12 Chat clamp |
| 13 | 1:58.125 | 189 | 13 Honest scope |
| 14 | 2:05.000 | 200 | 14 End card |
| end | 2:10.000 | 208 | |

Inside each scene, the camera moves and the click marks also start on beats or half-beats.

## 10. Sound design map

| Event | Sound |
|---|---|
| Frame 1 | One sonar ping, dry, short |
| Logo reveal | The chosen concept's sound (section 3) |
| A number lands (scenes 3, 4, 8) | A soft, low tick |
| The 1,800-block strip fills (scene 8) | A very quiet granular rise, under the VO |
| "refused" (scene 6) | One low thud, then 2.5 s without music |
| Zero hour (scene 10) | Music drops out; silence to the end of the scene |
| End card | The same ping as frame 1 |

No whoosh on cuts. No keyboard-typing loop: the terminal shot uses its real, quiet keys or none. Music is instrumental, below the VO (ducking in V6).

## 11. Footage grade and framing

- The captured UI already uses the identity's tokens, so there is no colour grade, no desaturation and no device frame.
- Full-bleed by default.
- Inset at 86% on ground with a 1 px `#2C4A43` border, radius 0 and no shadow when annotations need room.
- Annotations are Atkinson 700 ink text with a 2 px ink leader line, or coral only when they point at our band or our liquidity.

## 12. Footage slots (V4; capture notes in `docs/video/FOOTAGE.md`)

| Slot | Scene | What it shows | Duration (s) | Actions (s from first frame) |
|---|---|---|---|---|
| `s01-trace.mp4` | 1 | `/` hero echogram, 24 h, slow scroll or still trace | 7.000 | none (hold) |
| `s03-hero.mp4` | 3 | `/` hero with the size slider at $200, without | 9.700 | click 2.2, drag 3.6 |
| `s04-band.mp4` | 4 | `/` with the band in, with/without toggle | 11.267 | click 1.9, click 5.2 |
| `s05-recentre.mp4` | 5 | the feed's re-mint row, then its Blockscout tx | 26.033 | click 5.2, cut 5.3, loaded 21.0 |
| `s06-refusal.mp4` | 6 | the vault mandate panel, then Blockscout `BandTooWide(401, 400)` | 29.567 | cut 6.5, loaded 22.5, click 24.4 |
| `s07-client.mp4` | 7 | `/client` terms and the signed client mandate | 12.533 | none (hold) |
| `s08-hour.mp4` | 8 | the 12:00 UTC hour row and strip | 10.500 | none (hold) |
| `s09-hsp.mp4` | 9 | the HSP status reaching payment-safe; the Sepolia tx | 31.567 | cut 5.0, loaded 26.0 |
| `s10-zero.mp4` | 10 | the 13:00 UTC hour row: 0 of 1,800, no order | 10.467 | none (hold) |
| `s11-verify.mp4` | 11 | a terminal running `npm run verify` | 12.400 | trim (96.8 s removed) 4.5, exit 0 6.4 |
| `s12-chat.mp4` | 12 | `/console` chat and the proposal card | 18.867 | click 2.2, send 4.9, loaded 11.9 (wait trimmed, "trimmed" shown) |

Every clip is H.264, 30 fps CFR, 1920×1080, no audio, no system cursor. Action logs `video/capture/<shot>.actions.json` give each event as `{t, x, y, event}` (x/y in 1920×1080 px); the designed cursor and click marks follow them. On `cut`/`loaded` shots, the app part ends at `cut` and the explorer part starts at `loaded` (the page load between them is never shown). The canvas carries 960×540 proxies at the same paths; the full files replace them in V6.

## 13. Bans

`docs/video/BANS.md` (copied onto the canvas) holds VIDEO-PLAYBOOK section 5, DESIGN-PLAYBOOK section 4 and PLAYBOOK section 6. Every frame obeys them.

## 14. Locked at the V3 gate (owner, 12-02)

- **Reveal: B Collapse.** Source `video/storyboard/project/hf/reveal-b/`, render `video/storyboard/reveal-b.mp4`. Its letters finish at f46 (the brief's staggers), so the hold is ~1.5 s. V6 may trim the hold to land the cut on beat 11 (0:06.875).
- **Storyboard approved:** https://claude.ai/artifact/D4VZbkMsZkgjsaUuc7FCYt, 14 keyframes, copied to `video/storyboard/project/sb-*.dc.html`. Accepted deviations from SCRIPT.md:
  - scene 8's strip is echo-2 (D31)
  - scenes 1 and 13 carry on-screen text that differs from the VO ("$89k · WBTC/USDT · HSKSwap"; "Both agents: ours, for this demo")
  - no caption on the end card
- **Drift check (12-02):** clean.
  - Hexes are palette only. Plates are ground at 85%/92%.
  - Fonts are only Martian Mono and Atkinson.
  - No gradient, shadow, blur, radius, bounce or glow.
  - Reveal eases are power3.out / power2.in / none.
  - The A/B/C renders lint with 0 errors.

## 15. Not a slideshow (owner's requirement, checked in V6 and V7)

The video must never read as a deck with transitions. These checks are pass/fail on the rendered draft, using frames pulled at every cut:

- About 88% of the runtime is the real product (H/F shots). Designed-only scenes are 2, 13 and 14 (15 s in total), and none of them is a title card: 2 is the reveal born from the hook trace, 13 sits over the live echogram, and 14 is the end card.
- No "slide" holds. Every hold of 4 s or less has a live element (a number landing, a strip filling, the cursor, a camera move), and no frame is static for over 1.5 s. `freezedetect` at 1.5 s must come back empty.
- Hard cuts land on the beat. There are no dissolves, wipes, pushes or zooms as transitions, and no transition at all except the two match cuts (hook → reveal, the hour row). No shader is planned.
- Text beats are seven words or fewer. There are no bullets, no paragraph cards, and no "The Problem" or "Our Solution" chapter cards.
- Motion comes from the instrument and the camera, not from elements flying in. Text enters 8 px over 200 ms and nothing else slides in from off-frame.
- The judge pass in V6 watches the draft for any frame that looks like a slide, and fixes or cuts it.

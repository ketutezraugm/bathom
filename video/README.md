# Bathom demo video (`main`)

A HyperFrames composition: 1920x1080, 30 fps, 130 s. Plain HTML + GSAP, rendered to MP4 by the `hyperframes` CLI. This folder becomes the `video/` project. It was drafted in Claude Design from `brief/SCRIPT.md`, `brief/VIDEO-BRIEF.md`, `brief/FOOTAGE.md`, `brief/BANS.md` and the approved storyboard (sb-01 … sb-14).

Audio: none yet. VO, music and SFX are added in the edit bay.

## Requirements

- **Node.js 22+**
- **FFmpeg**

Verify: `npx hyperframes doctor`

## Preview, lint, render

Run these from this folder (the one containing `index.html`).

```bash
npx hyperframes preview
npx hyperframes lint          # 0 errors at hand-off (hyperframes 0.10.10); 35 warnings, see below
npx hyperframes render -o bathom-demo.mp4
```

Fonts: Martian Mono and Atkinson Hyperlegible Next load from Google Fonts (`<link>` in `<head>`). The renderer warned that neither family has a deterministic mapping and asked for `@font-face`. Localize them before the final render (for example `npx hyperframes-localize-fonts`), or text falls back to a generic face.

## Pins

- `gsap@3.15.0`
- `@hyperframes/core@0.8.206` (`dist/hyperframe.runtime.iife.js`)
- `@hyperframes/player@0.8.206` (`dist/hyperframes-player.js`, in `preview.html`)

## Layout of the composition

| Track | What | Notes |
|---|---|---|
| 0 | footage `<video muted>` | direct children of `#root`; `assets/footage/<shot>.mp4` (540p proxies now; 1080p masters replace them at the same paths) |
| 1 | `#logo-reveal` | reveal B Collapse, mounted from `compositions/reveal-b.html` at 3.5 s (byte-identical copy of `hf/reveal-b/index.html`) |
| 2 | `#live-trace` | the designed 24 h trace for scenes 13-14; one layer across the match cut into the end card |
| 3 | `#trk-<video>` | camera-tracking layer per footage segment: focus-pull and crop masks in the clip's own coordinates |
| 4 | `#sc01` … `#sc14` | scene overlay layers (`.scene.clip` + `.scene-content`) |
| 8 | `#captions` | caption layer, one styled sample line (see below) |
| 9 | `#cursor` | designed cursor, hidden, no keyframes |
| 10 | `#click` | designed click mark, hidden, no keyframes |

## Footage segments

| id | file | start-end (s) | data-media-start | why |
|---|---|---|---|---|
| v01 | s01-trace | 0-3.5 | 0 | |
| v03 | s03-hero | 6.5-13.0 | 1.6 | skips the hero top; slider on screen |
| v04 | s04-band | 13.0-24.0 | 0 | both toggle clicks (1.9, 5.2) |
| v05a | s05-recentre | 24.0-29.0625 | 0.2075 | app part, ends on the `cut` mark (5.27) |
| v05b | s05-recentre | 29.0625-34.0 | 21.4 | explorer from 21.4: the ad hide lands at 21.367, after `loaded` |
| v06a | s06-refusal | 34.0-39.375 | 1.13 | app part, ends on `cut` (6.505) |
| v06b | s06-refusal | 39.375-46.0 | 22.537 | explorer from `loaded`; "Show revert reason" click at 41.28 |
| v07 | s07-client | 46.0-58.0 | 0 | |
| v08 | s08-hour | 58.0-72.0 | 0 | clip is 10.5 s; the idle page's last frame holds 68.5-72 |
| v09a | s09-hsp | 72.0-76.875 | 0.121 | app part, ends on `cut` (4.996) |
| v09b | s09-hsp | 76.875-82.0 | 26.041 | Sepolia explorer from `loaded` |
| v10 | s10-zero | 82.0-94.0 | 0 | clip is 10.467 s; last frame holds 92.47-94 |
| v11 | s11-verify | 94.0-106.0 | 0 | the 96.8 s wait is cut inside the clip (4.455); "trimmed" shows from 98.75 |
| v12a | s12-chat | 106.0-111.0 | 0 | the typing, through `send` (4.858) |
| v12b | s12-chat | 111.0-118.0 | 11.86 | from `loaded`; the wait is cut; "trimmed" from 111.0 |

## Virtual camera and the cursor mapping

The camera tweens `scale`, `x`, `y` on each `<video>` and on its `#trk-<video>` layer, with `transform-origin: 0 0`. A point `(cx, cy)` in a clip's 1920x1080 space (the space of `capture/<shot>.actions.json`) lands on screen at:

```
screen_x = s * cx + x
screen_y = s * cy + y
```

`var CAMERA` in the script holds every segment's initial `[s, x, y]` and its moves `[t, kind, [s, x, y]]`. Every move is 700 ms `power2.inOut`. Between moves the state is constant; during a move, interpolate with the same ease. Absolute time `T` maps to clip time `t = data-media-start + (T - data-start)`.

To drive the cursor: for each `move`/`click`/`drag` event, convert `t` to absolute time (skip events outside the segment's window), map `(x, y)` through the camera at that time, and tween `#cursor` `x`/`y` (`autoAlpha: 1` while its segment is on screen). The cursor's tip is at the element's (0, 0) after its CSS offset. For a click, set `#click` at the same point and tween `scale 0 → 1` with `opacity 1 → 0` over 320 ms (`power3.out`). Ink always: no click in these shots is the primary action.

## Captions

`#captions` holds one styled sample line, shown in scene 3's window (6.5-13.0) so the style can be reviewed. Build the real lines from `npx hyperframes transcribe`, checked against SCRIPT.md, then widen `#captions` to 0-130. Style: Atkinson Hyperlegible Next 700, 40 px, at most 2 lines of 42 characters, centred, 72 px above the bottom edge, ground plate at 85%, active word ink (`.cap-word.is-active`), the rest muted. Never coral. No caption on the end card (an accepted storyboard deviation).

## Beat grid

Scene cuts sit at SCRIPT.md's timecodes, as asked. Most of those are off the 96 BPM placeholder grid, so V6 re-snaps them with the chosen track. Inner events (camera moves, focus pulls, text, figures) are on beats or half-beats.

## What to refine in Claude Code

- **Retime against the VO.** Most beats were placed on the grid and against an estimated VO pace. The ones that must land on words: the 0.442% → 0.333% change (scene 4, 20.625), the "401 > 400" panel on "refused" (42.81), the strip fill and "1,027" (63.75 / 65.625), and "$0.57" (68.125).
- **Scene 1 → 2 match cut.** The push (1.328x, -378.1, -353.3) lines the footage grid up with reveal B's field. It was measured on the 540p proxy and is accurate to a few px, so recheck it on the master.
- **Reveal B's hold.** It ends with a ~1.47 s hold; V6 may trim it to land the cut on beat 11.
- **Explorer focus pulls.** On the white Blockscout pages (scenes 5, 6, 9), the ground-at-65% veil reads as a grey-green wash. Judge it in motion; restoring sooner is an option.
- **Drive the three layers.** Cursor, click and captions are drawn but have no keyframes.

## Lint warnings left on purpose

- `nested_structure_needs_subcomposition` (31): scene layers, tracking layers, the trace and the three driven layers contain nested markup. Splitting each scene into its own sub-composition would clear them, but the camera tweens must stay on the root's `<video>` elements.
- `composition_file_too_large`, `timeline_track_too_dense`: the same advice.
- `gsap_timeline_set_initial_hide` in `compositions/reveal-b.html`: the approved reveal is kept unchanged.

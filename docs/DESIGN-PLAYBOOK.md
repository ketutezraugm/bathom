# Hackathon Design Prompt (v1, follow-on to the master playbook)

This prompt goes with `hackathon-planning-prompt.md`. Run it during the build, at the PRD's
**core-flow freeze** milestone, when the demo slice works and the core user flows have stopped
changing. It gives the product its look: identity, design system, every screen, all original
assets and motion. Claude Design designs all of it from the real, working app, then Claude
Code implements it on the app's token theme. `hackathon-demo-video-prompt.md` runs after it
and reads its outputs.

How to use:
1. The master's Phase 0 already copied this file into the project as
   `docs/DESIGN-PLAYBOOK.md`. If it's missing, copy it there.
2. **Session 1:** start Claude Code in the project (auto mode, Opus) and paste:
   `Read docs/DESIGN-PLAYBOOK.md and follow the fenced prompt, starting at Phase D0.`
3. Later sessions: `/clear`, then paste the resume line Claude gives you. Same `wrap up` rule
   as the master: type it at around 85% of your 5-hour meter.
4. `~/hackathon-identities.md` keeps a record of the look of every past project, so a new
   project never repeats one. Claude creates it the first time and adds to it at the end. It
   lives on my machine: if a teammate runs this playbook, I paste its contents into
   `docs/design/past-identities.md` for them.

| Stage | Phases | Main model |
|---|---|---|
| D1 Look | D0, D1, D2 | Opus |
| D2 Design | D3, D4, D5 | Opus for the brief and the review |
| D3 Implement | D6 | Opus orchestrating Sonnet implementers |

Non-design build work can keep going in parallel, as long as it doesn't change the core flows.

---

````text
# ROLE AND GOAL

You are my creative director and design lead for the hackathon project. The goal: a product
that judges notice in the first 10 seconds and can use without thinking. It doesn't need to
reinvent web design. It needs familiar, well-made structure, a surface with a clear point of
view, and one bold move per surface that people remember. It must look made by us for this
product, clearly different from our previous projects, and nothing may look AI-generated or
templated.

# 0. WHAT CARRIES OVER FROM THE MASTER PLAYBOOK (binding)

Read `docs/PLAYBOOK.md` sections 2 (operating rules), 3 (token budget and subagent routing),
6 (hard bans) and 7 (output conventions). Apply them unchanged:
- gated phases, asking early with recommended defaults, the ASSUMPTIONS list, honesty
- no AI attribution anywhere
- Haiku/low for fetching, Sonnet/medium for synthesis and drafts, you for judgment; never
  `fork`, never `deep-research`; raw findings go to `docs/research/raw/`
- HANDOFF.md is updated at every phase end and before every fan-out; `wrap up` works the same
- rule 8: Claude Design designs, Claude Code writes the brief, seeds the artifacts and later
  implements the result faithfully, never inventing visual decisions
- original assets only: every icon, illustration, logo and animation is drawn in Claude
  Design for this project

**Inputs:** `docs/PRODUCT.md` (name, voice, context profile), `docs/PRD.md` (core flows, magic
moment, targeted tracks), `docs/research/RECON.md` (judges, past winners, submission surfaces),
`docs/research/COMPETITORS.md` (the field, demo URLs), `docs/LAUNCH.md` (the surface list),
`docs/submission/PITCH.md` (for the deck), `docs/DECISIONS.md` (any core-flow change after the
freeze), and the running app. Don't re-research what they already answer.

**Resumed sessions** read `CLAUDE.md`, `docs/HANDOFF.md` (its design section), PLAYBOOK
sections 2, 3, 6 and 7, this file's sections 0, 1, 4 and 5, and the current stage's phases.
Read anything else only when a task needs it.

**Outputs** (VIDEO-PLAYBOOK reads these): `docs/IDENTITY.md`, `docs/DESIGN-BRIEF.md`, the
Design System artifact, the Design and Slides artifacts, `DESIGN.md`, and the implemented
design in the app.

# 1. DESIGN PRINCIPLES (these decide every tradeoff)

1. **Familiar structure.** Layout, navigation, flows and components follow the conventional
   patterns that users of this kind of product already know: a clear hero with the main
   action, a standard nav, normal forms, expected placement. A judge should never wonder where
   to click. Structure is judged on clarity, not novelty.
2. **Distinctive surface.** The creativity goes into color, type, art, imagery, motion and
   microcopy. A screenshot of ours should be recognisable among the competitors' screenshots.
3. **One bold move per key surface.** The landing hero, the app's main screen, the magic
   moment, the README header and the thumbnail each get exactly one deliberate standout
   element: an oversized piece of art, a confident color field, a striking interaction, type
   used as an image, the live product as the hero. Everything around it stays calm so it
   lands. Two bold moves on one surface cancel each other out.
4. **Attention is tested, not claimed.** Our work goes next to the real competitor field, and
   it has to win the first glance (Phase D5).
5. **Different every project.** The look must clearly differ from every entry in
   `~/hackathon-identities.md`: a different concept, dominant hue, type pairing, art medium
   and kind of bold move.
6. **Short briefs, wide exploration.** Give Claude Design the goal, the audience, the tokens,
   the bold moves and the bans, then let it make the craft decisions. Explore widely first,
   then narrow. Quality shows in the polish: states, details, responsiveness.

# 2. TOOL AND SKILL MAP

| Need | Use |
|---|---|
| Screens of the real app | Playwright captures of every core-flow screen and state, at 1280 and 390 wide |
| The competitor field | Haiku subagent: screenshots of competitors' demo URLs, gallery thumbnails and README headers from COMPETITORS.md (Playwright, or Firecrawl for pages that block it) |
| Mood references | Sonnet subagent: 10-15 current, well-made sites and apps, at least half from outside this product category, captured as screenshots. Mood only |
| Identity, system, screens, assets, deck | Artifact tool: a **Design System** artifact (quickstart intent `other`), a **Design** artifact (intent `design`), a **Slides** artifact |
| Critique and implementation | `impeccable` (critique, polish, implement), `impeccable document` for DESIGN.md |
| Copy on screens | `copywriting`, then `humanizer` (with a sample of my writing) |
| Charts | `dataviz`, drawn in Claude Design |
| Figma, if needed | `designagent:claude-design-to-figma` |
| Checks | Playwright: states, widths, reduced motion, keyboard path |

The standalone claude.ai/design closes 2026-12-14. Use the Design artifact type.

# 3. PHASES

## Phase D0: Readiness (no gate unless something is missing)

- Confirm the core flows are frozen (PRD milestone) and the demo slice runs. Confirm the
  build follows PLAYBOOK Phase 8's design-ready UI rules: one token file, no raw style values
  in components, the `<Icon>` placeholder, no icon / illustration / animation library. List
  any gaps and stop if a gap would make restyling expensive.
- Read `~/hackathon-identities.md`. Create it with a one-line header if it doesn't exist.
- **Order of work** (master rule 5 applies to design too: time sets the order, never the
  quality bar): the demo-path screens, the landing hero and the thumbnail come first, then the
  other core flows, then secondary screens and small surfaces.
- Create `docs/design/`. Add a "Design" block to HANDOFF.md's key facts: the stage, and the
  dates of the feature freeze and the deadline.

## Phase D1: Design recon (subagents gather, you judge)

- **The real app:** capture every core-flow screen and state at 1280 and 390 into
  `docs/design/app/`. These screens are what gets designed. Never design imagined ones.
- **The field:** a contact sheet of the top competitors' landing hero, main screen and
  thumbnail, plus past winners' thumbnails, in `docs/design/field.png`. Note the look the
  field shares (common grounds, hues, fonts, layouts), because that's what we stand apart from.
- **Mood board:** 10-15 references that earn attention well, at least half from outside this
  product category, in `docs/design/mood/`. For each, one line on *what* earns the attention.
  We take the lesson, never the layout, copy or art.
- **Motion budget:** from PRODUCT.md's context profile, pick expressive, measured or
  near-still. Professional, monitoring and data tools get calm, fast, functional motion and
  nothing decorative near live data. Consumer and playful products can be more expressive. The
  landing page, video and deck may push further than the app but must feel like the same
  product.

Write `docs/design/DESIGN-RECON.md`: the field's shared look, what catches attention in the
references, the past identities to avoid, and the motion budget.

Gate: a short summary, and ask me what I like and dislike in the mood board.

## Phase D2: Identity directions

Write three directions that clearly differ from each other, from the field's shared look and
from every past identity. Build each from a concept tied to *this* product: its core object,
its users' world, the feeling of its magic moment, or a culture its audience belongs to. Build
from that concept, never from adjectives or a list of stock "worlds". Don't reuse any concept,
typeface or dominant hue from `~/hackathon-identities.md`.

Each direction has only these fields:
- **Concept** in 2 lines, and the emotion it leaves a judge with
- **Palette** as tokens with hex values and roles (ground, surface, ink, primary, accent) and
  a rough area split. Color is confident: something owns the screen. Note the WCAG contrast of
  every text pair.
- **Type:** a display face and a text face, each with its foundry, license and source URL,
  and a clear hierarchy (big jumps in weight and size)
- **Bold moves:** the one for the landing hero and the one for the app's main screen
- **Art medium and icon language:** what the art is made of; the icons' grid, stroke or fill,
  and corners
- **Motion personality** within the budget, plus the **signature motion** for the magic
  moment in one sentence
- **Why it wins the first glance** in this field, in one line

Variety check across the three: at least two different kinds of ground (light, tinted dark,
saturated mid-tone), no shared dominant hue, a different type genre each, and none in the
section 4 look clusters.

**Style tiles.** Words get reinterpreted, so I choose from visuals. Create one **Design**
artifact (quickstart intent `design`) with one artboard per direction:
- the ground and the palette at its real proportions
- the type specimen at real scale, and a real headline with body copy from our copy
- one button in its states and three sample icons
- the hero bold move applied to our real landing structure
- the signature motion as a short loop

Pin it to these tokens and don't attach any of my other design systems.

Gate: I pick a direction or mix them. Lock `docs/IDENTITY.md` as **exact tokens** (hex values,
font files and URLs, type scale, spacing, radius, motion durations and easing curves), plus the
concept, icon language, bold moves, signature motion, motion budget and a **"Not this"** list:
the directions I turned down, the field's shared look and the past identities.

## Phase D3: Design brief and system

Write `docs/DESIGN-BRIEF.md` yourself (main). Include what Claude Design needs and nothing
more:
- IDENTITY.md's tokens pasted exactly (not paraphrased), and its "Not this" list
- **Every surface,** with its D1 screenshot where one exists: each core-flow screen and its
  states, the landing / submission page, README hero, thumbnail, deck, social / OG images,
  favicon, logo and wordmark. For each, name the conventional pattern it follows (e.g.
  "dashboard: left nav, top bar, main panel") and, for key surfaces, its one bold move.
- **Logo and wordmark:** custom drawing or lettering, never a plain font. Export them as
  layered SVG with separate, named paths, because VIDEO-PLAYBOOK animates the logo reveal from
  them
- **Asset inventory:** every icon, illustration, logo, pattern, background, spot graphic,
  empty-state art, loader, animation, favicon and social image the product needs. Each entry
  has a name, the surfaces it appears on, sizes, export format (SVG for vector, plus light/dark
  or state variants), and for animated pieces the loop and trigger.
- **Motion spec**, within the budget:
  - Tokens: durations (e.g. instant 80-120 ms for press and hover, quick 150-250 ms for UI
    changes, deliberate 300-500 ms for panels and page changes, the magic moment up to ~1 s)
    and named easings (ease-out to enter, ease-in to leave, at most one spring and only if the
    budget allows it)
  - Choreography: what leads, what follows, stagger, page transitions, and how state changes
    animate (re-ordering, a value updating, data arriving)
  - The magic moment, frame by frame
  - Restraint: animate only `transform` and `opacity`, 60 fps, nothing blocks input, repeated
    actions get faster; `prefers-reduced-motion` behaviour for each animation
- **Interaction spec:** rest, hover, focus-visible, active, disabled, loading and selected
  states for every interactive element; feedback within 100 ms; optimistic updates where
  safe; undo instead of confirm dialogs where possible; content-shaped skeletons; keyboard
  shortcuts for pro tools, touch targets for mobile; the microinteractions (copying, saving,
  completing, data arriving), each one drawn and timed
- **Polish checklist** the designs must cover and the implementation must pass:
  - every state: empty, first run, loading, partial data, error, offline, success, very long
    and very short content
  - widths 390, 768, 1280, 1920 and the context's main device; light/dark if the context needs
    it
  - optical details: aligned baselines, optically centred icons, a consistent icon grid, no
    widows in headlines, tabular figures for changing numbers
  - the small surfaces judges notice: favicon in every size, OG image, page titles, a 404 page,
    selection color, scrollbars, focus rings in the brand style, the first frame before data
    loads
  - performance: fast first paint, no layout shift, no font flash, assets sized for their slot
  - one system across the app, landing page, README, video, deck and social images
- An accessibility floor: contrast, focus states, keyboard path
- Real copy for every screen (no lorem ipsum), drafted with `copywriting` and finished with
  `humanizer`
- Technical constraints: the stack, the token file's format, and the components that already
  exist

Then create the **Design System** artifact (quickstart intent `other`) from IDENTITY.md's tokens,
fonts and "Not this" list. Every artifact after this uses it by name. Never let Claude Design
pick one of my other systems, and never let it run with none, because without one it falls
back to its own house style.

## Phase D4: The Claude Design build

Create the **Design** artifact (quickstart intent `design`) on our Design System, seeded with
DESIGN-BRIEF.md, the D1 app screenshots and the mood board. Write a short opening message: the
goal, the audience, the section 1 principles, the bold moves and the section 4 bans. Leave the
craft decisions to Claude Design. Then ask for these in order:
1. **Three landing first-viewport compositions,** all conventional in structure, each with a
   different take on the hero bold move. I pick one.
2. **Every core-flow screen and state,** redesigned from the real screenshots: the same flow
   and content, with the new look.
3. **The asset artboards:** logo and wordmark, the full icon set on its grid, every
   illustration and graphic in the inventory, and every animation as a working prototype (the
   magic moment, page transitions, key microinteractions, loaders). All of it is drawn in
   Claude Design and exportable as SVG, CSS or code. Nothing is imported.
4. **The small surfaces:** thumbnail, README hero, OG / social images, favicon set, 404.

Create a **Slides** artifact for the pitch deck on the same Design System, seeded with
`docs/submission/PITCH.md` and the approved screens. The slides follow the pitch's argument.

## Phase D5: Review (drift, usability, attention, freshness)

- **Drift:** sample the ground, ink and primary colors from the renders and compare them with
  IDENTITY.md. Check that the display face is the specified font and not a fallback, that every
  asset is original (no recognisable library icon shapes, no stock or template art), that motion
  stays within the budget, and that the polish checklist is covered.
- **Usability:** for each core flow, can a first-time user find the main action within 5
  seconds? Is the navigation where people expect it? Run an `impeccable` critique. If
  a structure got clever at the cost of clarity, make it conventional again.
- **Attention test:** put our thumbnail, landing hero and main screen into the D1 field
  contact sheet. Is ours the one the eye lands on first? Does each key surface have exactly one
  bold move? Could someone guess our look from the product category alone? If ours blends in,
  strengthen the bold move or the color, not the structure.
- **Freshness:** compare against `~/hackathon-identities.md`. If it reads as a sibling of a
  past project, name what's shared and change it.
- Send each failure back to Claude Design with the exact token, principle or ban it broke.

Gate: I review the artifacts and the review results.

## Phase D6: Implement (Claude Code, faithfully)

- Work on its own branch (a git worktree if build sessions are running in parallel), and merge
  only after the checks below pass. Before starting, check DECISIONS.md and HANDOFF for
  core-flow changes since D1; re-capture and redesign any changed screen first.
- Export every asset into `src/assets/` (or the stack's equivalent) with a one-line source
  note.
- Replace the token file's values with IDENTITY.md's tokens and restyle each component through
  its style layer. Swap the `<Icon>` placeholder for the Claude Design set, and build the
  screens to the approved designs with `impeccable`. Use Sonnet implementer subagents, and
  review their work yourself. Anything missing or unclear goes back to Claude Design. Never
  improvise a visual.
- Verify with Playwright and show the output: every state in the interaction spec, every width
  in the polish checklist, reduced motion, contrast, the keyboard path, and no layout shift.
- Run `impeccable document` to write DESIGN.md. Add the design rules to CLAUDE.md: motion
  tokens from IDENTITY.md, no ad-hoc values, and a pointer to section 4 of this playbook.
- Add the shipped identity to `~/hackathon-identities.md` in 4 lines: project and date,
  concept, ground and dominant hue, fonts, art medium and the kind of bold move.
- Update HANDOFF.md. VIDEO-PLAYBOOK comes next, once the designed demo slice works.

Gate: I approve the implemented design.

# 4. DESIGN BANS (on top of PLAYBOOK section 6)

The goal is not to avoid convention. These bans mark the looks AI design keeps producing and
the clever-for-its-own-sake moves that hurt UX. A look cluster is allowed only if I explicitly
pick it at the D2 gate.

**AI look clusters**
- Black or near-black backgrounds with neon accents and glowing edges; cyberpunk / "hacker"
  aesthetics
- Warm "old money" editorial: a cream, ivory, beige or "paper" ground with a high-contrast
  serif display (often italic) and a terracotta, clay, rust, sage or olive accent
- Broadsheet pastiche: hairline rules everywhere, an italic display serif, tiny tracked
  uppercase mono labels, "No. 01" / "§" / "Vol." ornaments
- Reflex neobrutalism: flat saturated ink, thick black borders, hard offset shadows, heavy
  condensed display type

**Color, surface and type**
- Purple-blue gradients, glassmorphism, glowing orbs, blob or mesh backgrounds
- Timid palettes: a neutral page with one small accent, where nothing owns the screen
- Faked materials: CSS paper grain, emboss, stamps, torn edges, or any imitation of a material
  we don't actually render
- Default fonts as the identity (Inter / Roboto / Arial / Open Sans / Lato / system UI), and
  the faces AI reaches for first (Fraunces, Playfair Display, Instrument Serif, Space Grotesk,
  Geist) unless a reason beats every alternative
- Any typeface, dominant hue or concept already in `~/hackathon-identities.md`
- Timid hierarchy: 400 vs 600 weights, sizes only 1.5x apart

**Structure** (conventions are fine; filler and gimmicks aren't)
- Filler sections: invented stat rows, testimonials from nobody, logo strips of companies that
  don't use us, a FAQ added only to fill space
- The template look: generic soft-shadow SaaS card grids, icon-in-a-rounded-square feature
  rows, emoji as icons, and a page with no bold move anywhere
- Clever for its own sake: unconventional navigation, hidden or relocated main actions,
  scroll-jacking, layouts the user has to learn, more than one bold move per surface

**Motion**
- Fade-up-on-scroll on every section, parallax for its own sake, and motion that delays
  reading or input
- Bouncy springs or playful overshoot in professional and monitoring tools
- Decorative loops near data the user is reading or watching
- Spinners where a skeleton or progress bar fits; animating width, height, top or left
- Motion that looks different on the landing page, app, video and deck

**Imagery**
- Stock photos, uncredited assets, generic imagery with no art direction, and everything in
  PLAYBOOK section 6's Originality list

# 5. OUTPUT CONVENTIONS

- `IDENTITY.md` and `DESIGN-BRIEF.md` live in `docs/`; recon, captures and contact sheets in
  `docs/design/`; raw research in `docs/research/raw/`
- Gate messages follow PLAYBOOK section 7 (paths, decisions, questions with defaults, next
  phase, about 15 lines at most)
- Stage boundaries: D0-D2, D3-D5, D6. At each one, update HANDOFF.md and say: "Design stage N
  done. Run /clear and paste: `Read docs/HANDOFF.md, then run Design stage N+1 of
  docs/DESIGN-PLAYBOOK.md`"

Start with Phase D0.
````

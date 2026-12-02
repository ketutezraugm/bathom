# BANS (verbatim, for the video storyboard and build)

# 5. VIDEO BANS (on top of PLAYBOOK section 6 and DESIGN-PLAYBOOK section 4)

**Slide-deck tells**
- title card → screenshot → title card rhythm; bullet lists or paragraphs on screen
- a static frame held over about 1.5 s with nothing alive in it; Ken Burns on screenshots as the
  main motion
- an "Agenda", "The Problem" or "Our Solution" chapter card; a team-photo slide (unless the
  rules require a team intro, and then it's designed)

**Motion and effects tells**
- stock transitions: cube, spin, page curl, zoom blur, star wipe, glitch, slideshow dissolves on
  every cut
- preset light leaks, lens flares, chromatic aberration, VHS or film-grain overlays, generic glow
- reveal templates: particles assembling, liquid splash, smoke, 3D spin of the logo, a light
  sweep across the wordmark
- everything moving at once with the same ease; bouncy overshoot unless IDENTITY allows it;
  shader transitions on more than two cuts

**Sound tells**
- a whoosh on every cut; stock keyboard-typing loops; music with vocals under the VO;
  "epic trailer" drums or corporate ukulele by default
- a VO that reads the on-screen text aloud

**Honesty**
- fake UI passed off as the product, sped-up footage with no label when speed is the claim,
  or results the product can't actually reproduce live
- AI-generated video, images or avatars; stock footage; catalog visuals of any kind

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

# 6. HARD BANS (ideas, copy, assets)

Visual design bans live in DESIGN-PLAYBOOK section 4. These apply everywhere.

**Ideas**
- The cheap-idea patterns in Phase 2, unless the twist would surprise a judge who has seen 50
- Shrinking, simplifying or swapping the picked idea for time reasons without my approval
- Sponsor tech used as a token integration just to tick a track box

**Copy**
- Copy like "Revolutionize", "Seamless", "Unleash", "✨ AI-powered", "Empower", "Elevate"
- Mad-lib headlines ("The AI-powered X for modern Y", "Meet X"), "It's not X, it's Y" reveals,
  rule-of-three slogans, and benefit lines that could belong to any product
- Lorem ipsum anywhere, including seed data

**Originality** (every visual element is made in Claude Design for this project)
- Icon libraries of any kind (lucide, heroicons, Feather, Font Awesome, Material, Phosphor,
  Tabler, react-icons), and redrawing one of their icons
- Illustration libraries and kits (unDraw, Storyset, Humaaans, Blush, Open Peeps), clip art,
  stock photos and vectors, template or UI-kit visuals, Dribbble-style borrowed art
- Marketplace animations (LottieFiles, template motion presets) and AI image-generator output
- Cloning any reference's or competitor's layout, text or artwork; references are for mood only
- Allowed exceptions: licensed typefaces, our own product screenshots, and code libraries
  that add behaviour without visuals (headless UI primitives, a chart renderer we fully
  restyle)


# Design recon (Phase D1, 2026-12-01)

## The real app (`docs/design/app/`, 1280 and 390 wide)

| Screen | Files | State captured | Notes |
|---|---|---|---|
| Public `/` | `home-*` | Live pool data, our position not deployed, no actions, no hours, outside clients unavailable | Main judge surface. Hero numbers: depth within 2% ($882), impact with vs without (0.448% vs 0.448%), liquidity-by-price chart with a with/without toggle, a trade-size slider, then three feed lists |
| Operator sign-in | `console-*`, `vault-*` | Signed out | One full-width button |
| Console `/console` | `console-in-*` | Signed in (local), chat empty | Chat input only until a message is sent |
| Vault `/console/vault` | `vault-in-*` | Signed in (local), deployed mainnet vault, no position | Band, inventory, fees/IL, mandate headroom bars, owner controls (Pause/Unpause, stop-loss `trip()`) |
| Client `/client` | `client-*` | **Server error** (bug, see below) | Mandate card, held hours with owner approve, recent payments |
| Run history `/history` | `history-*` | Empty | One row per hour, last 48 h |
| 404 | `404-*` | Next.js default | Needs a designed 404 |

**Not capturable yet (code exists, data doesn't):** a live position on the chart and vault, the agent-action feed, hourly reports, the paid/refused hour lines, a chat answer and its proposal card with the mandate diff, held hours on `/client`, history rows. They need T07b (first mint) and the first metered hours. Their copy is fixed in `docs/PRODUCT.md` (sample copy) and the components (`ProposalCard`, `Bar`, `Held`, `Lists`). Recapture once live, or from a fork run.

**Build bug found:** `/client` throws "no data" in production. `app/client/page.tsx:13` calls `must()` on the `client_mandate` query, which returns no row before the client owner signs a mandate. It needs an empty state ("No client mandate yet...") before judges open it.

## The field (`docs/design/field.png`, detail in `docs/research/raw/design-field.md`)

12 captures: 7 live heroes (Flow, Kairox, clerk-it, Sealed 404, InvoiceGuard, BountyPilot, HSK Vault Trader) and 5 README tops. The shared look:
- **Grounds split by surface:** dashboards are near-black (Kairox, clerk-it, Vault Trader); landing pages are white or off-white (Flow, InvoiceGuard, BountyPilot).
- **One warm accent:** yellow/amber highlights (Flow, clerk-it), teal/green on dark (Kairox), red only for alerts. Almost no blue.
- **Type:** Inter or the system stack, plus a mono for numbers. Flow and clerk-it use a heavy condensed display in caps.
- **Layout:** a big headline with two CTAs, then a product mock card (Flow, InvoiceGuard), or a huge numeric readout filling the first screen (clerk-it, Vault Trader).
- **READMEs:** plain GitHub, no header art anywhere. A designed README hero stands out by default.

To stand apart: avoid near-black dashboards, yellow/amber or teal accents, heavy condensed caps, and the "huge ticker number on black" hero. The open ground is a confident, saturated colour field that is neither black nor white, a distinctive non-Inter face, and a hero built from our real chart instead of a mock card.

## Mood board (`docs/design/mood/`)

Contact sheet: `docs/design/mood.png`. 13 references, 11 from outside crypto (detail and one line each in `mood/README.md`). What earns attention:
- **One saturated field owns the viewport** (Wise lime, GOV.UK blue, Ventusky magenta-amber, NOAA orange on pale). It reads from the back of a room, and everything else can stay near-monochrome. This fits a projector demo.
- **The data is the art** (Ventusky, Windy, NOAA, FRED). The live layer fills the hero with a small legend at the edge. Our liquidity-by-price chart can be the hero the same way.
- **Only one variable carries colour** (yr.no temperature, NOAA coverage). Dense grids stay readable in two seconds. This is the rule for the console: colour means "in band / held" and nothing else.
- **Plain large statements plus real live numbers** (Flighty status lines, Morpho totals) beat illustration. This matches the PRODUCT voice ("Depth held in 1,692 of 1,800 blocks").
- **A type pairing as identity** (Observable sans and serif, Pudding chunky serif and mono). The pairing carries the brand where there's no art.

Near-black (teenage.engineering, nothing.tech, CERN, nullschool, Jupiter) and glowing-orb (Uniswap) candidates were rejected as banned clusters. Wise's stacked condensed caps sits close to the field's Flow and clerk-it heroes, so take its colour lesson, not its type.

## Past identities to avoid

`~/hackathon-identities.md` was created today and is empty: there are no past looks to avoid yet. The field above and the DESIGN-PLAYBOOK section 4 clusters are the only constraints.

## Motion budget: measured

PRODUCT.md puts Bathom in the professional monitoring class: real funds, a dense operator console, judges reading numbers on a projector. So:
- **App:** calm, fast, functional. Durations 80-250 ms; ease-out on enter. Values update in place with no count-up, flash or loop near live numbers. Changing values use tabular figures so nothing shifts.
- **One signature motion, at the magic moment only:** the hour's report settling (blocks in band filling, then the owed amount resolving). It runs once per hour or demo replay, up to about 1 s, and is skipped under reduced motion.
- **Landing, video, deck:** may run the signature motion larger and let the chart draw in once, but they use the same easing and timing family as the app. No parallax, no fade-up on scroll.

# Design field: competitor screenshots

Captured 2026-12-01 with Playwright chromium, 1280x800, 4 s wait. Contact sheet: `docs/design/field.png`. Files under `docs/design/field/`.
Fonts: from page CSS or Google Fonts links where curl could read them; `look` where the CSS is bundled in JS (flow, kairox).

| Slug | URL | Files | Ground | Dominant hue | Fonts | Layout pattern |
|---|---|---|---|---|---|---|
| flow | https://flowverse.cloud | flow-hero.png | light | yellow/black accent | look: heavy condensed grotesk (display), sans body | Big uppercase hero headline, two CTA chips, text block centred |
| kairox | https://kairox-beta.vercel.app | kairox-hero.png | dark | teal on near-black | not identifiable (bundled CSS) | Sign-in modal over blurred app; no marketing hero captured |
| clerk-it | https://godson-droid.github.io/clerk-it | clerk-it-hero.png | dark | amber on black | Inter + JetBrains Mono (Google Fonts) | Oversized display headline, mono numeric readout, dense header strip |
| sealed | https://sealed-olive.vercel.app | sealed-hero.png | light | none (grey text) | not identifiable | 404 page ("This page doesn't exist"); not a landing. Flag: no usable hero |
| invoiceguard | https://useinvoiceguard.vercel.app | invoiceguard-hero.png | light | red alert card, amber nav | system sans (look) | Centred headline, product mock card below (split alert UI) |
| bountypilot-hsp | https://thebunnygoyal.github.io/bountypilot-hsp/demo.html | bountypilot-hsp-hero.png | light | blue/grey, one amber button | -apple-system stack, ui-monospace | Single narrow column: explanation, then a demo card with steps |
| hsk-vault-trader | https://hsk-vault-trader.vercel.app | hsk-vault-trader-hero.png | dark | teal/green figures | system-ui | Dashboard: stat blocks left, journal list below |
| krono-aegis | https://github.com/sreenivasivbieb/automatic-trading-agent | krono-aegis-readme.png | dark (GitHub) | none | GitHub UI | README via repo page; no hosted demo |
| arbguard | https://github.com/liam1024-tech/arbguard | arbguard-readme.png | dark (GitHub) | none | GitHub UI | README via repo page; no hosted URL |
| hsp-a2a-firewall | https://github.com/vektorG/hsp-a2a-firewall | hsp-a2a-firewall-readme.png | dark (GitHub) | none | GitHub UI | README; its GitHub Pages demo URL was not in the research docs |
| chessxu-proofpay | https://github.com/morelucks/chessxu-ai | chessxu-proofpay-readme.png | dark (GitHub) | none | GitHub UI | README; Vercel demo URL not in the research docs |
| tickrail | https://github.com/sopiahusen42/tickrail | tickrail-readme.png | dark (GitHub) | none | GitHub UI | README; no hosted demo |

Failed: none. Sealed loaded but returned a 404 page. Skipped: the 25-shot cap was not reached (12 shots). Main app routes were not captured (no obvious route in the docs). Not captured: Clodds, omega, spreadpilot, horizon-trader (no URL in the docs).

## Shared look of the field
1. Grounds split: most hosted apps are dark (kairox, clerk-it, vault-trader); the marketing landings lean light (flow, invoiceguard, bountypilot).
2. Hues cluster on one accent per project: yellow or amber, teal or green, one red for alerts. Blue shows only in the bountypilot demo.
3. Type: Inter with a mono (JetBrains Mono or ui-monospace) for numbers is the common pairing; several pages use the system stack.
4. Layouts: a big headline plus two CTAs is the default hero; dashboards use stat blocks above a journal or list.
5. Hero pattern: a product mock or card sits under the headline (invoiceguard, flow), or a numeric readout fills the first screen (clerk-it, vault-trader).

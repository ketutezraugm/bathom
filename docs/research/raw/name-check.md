# Name check: Plumb, Ballast, Sounding, Tidemark, Depthwise

Checked 2026-11-28. Domain results come from NS lookups, so "taken" means a zone exists and "free" means no NS record (not a registrar check). X results are a plain HTTP check of x.com/<handle> (200 = account exists, 404 = not found, not a confirmed availability).

| Name | Verdict | Crypto/DeFi conflicts | Hackathon competitor-list | Domains (.xyz / .finance / .money / get<name>.com) | GitHub user/org | X (@name / @nameXYZ) |
|---|---|---|---|---|---|---|
| Plumb | Strong conflict | Live DeFi protocol at useplumb.net with a PLUMB token (HYPE/Elysium), feeds and buybacks; plumbmarkets.com ("measured, not promoted") | No match | plumb.xyz taken; plumb.finance taken; plumb.money free; getplumb.com taken | user `plumb` taken (2 repos, unrelated) | @plumb: 200 (taken); @plumbxyz: 404 |
| Tidemark | Strong conflict | tidemarksol.space: self-tending Solana liquidity (Meteora DLMM bins, pays fees), nearly the same niche as an LP/market-making product; separate "Tidemark" agentic crypto desk (SoSoValue buildathon) | No match | tidemark.xyz taken; tidemark.finance taken; tidemark.money free; gettidemark.com taken | user `tidemark` taken (0 repos); gh repo zbndev/tidemark (Windows AI quota tool, unrelated) | @tidemark: 200 (taken); @tidemarkxyz: 404 |
| Ballast | Minor to moderate conflict | "Ballast" shows up as a token listing (#11 Ballast) in a DEX context; not verified as a protocol | No match | ballast.xyz: no NS answer (unknown); ballast.finance taken; ballast.money taken; getballast.com taken | user `ballast` taken (3 repos, unrelated) | @ballast: 404; @ballastxyz: 404 (not confirmed free) |
| Sounding | Minor conflict | No crypto product found in search | No match | sounding.xyz taken; sounding.finance free; sounding.money free; getsounding.com taken | org `sounding` taken (0 public repos) | @sounding: 200 (taken); @soundingxyz: 404 |
| Depthwise | Clear on crypto, weak domains | No crypto product found; name is generic in ML (depthwise convolution) | No match | depthwise.xyz taken (parked); depthwise.finance free; depthwise.money free; getdepthwise.com free | user `depthwise` taken (8 repos, ML, unrelated) | @depthwise: 404; @depthwisexyz: 404 (not confirmed free) |

## Notes
- Plumb and Tidemark both have live products in the same niche (DeFi liquidity and Solana LP). Avoid unless the team wants a crowded name.
- Ballast, Sounding and Depthwise have no crypto product found in search. Each has a taken .xyz domain, so the .finance or .money variant is the workable domain.
- No candidate appears in docs/research/raw/competitor-list.md (case-insensitive grep, no hits).
- Not checked: trademark registries, app stores, and a full crypto-token scan (CoinGecko, DexScreener) beyond the single web search.

## Coined names (round 2)

Checked 2026-11-28. Same method as round 1: NS/nslookup for domains (NXDOMAIN is weak evidence, not a registrar check), `gh search repos` plus a GitHub profile HTTP check, and an HTTP check of x.com/<handle> (200 = account exists). Crypto conflicts come from one web search per batch, so a token scan is still needed.

| Name | Verdict | Crypto/DeFi conflicts | Hackathon competitor-list | Domains (.xyz / .finance / .money / get<name>.com) | GitHub user/org | X (@name) |
|---|---|---|---|---|---|---|
| Bathom | Minor conflict | No crypto product found. "Bathom" is a near-variant of Bathomet and a Windows batch-tool name (batome) only. Not a common word | No match | bathom.xyz, .finance, .money: NXDOMAIN (likely free); bathom.com taken; getbathom.com NXDOMAIN (likely free) | user `bathom` taken (profile page exists, 0 relevant repos) | @bathom: 200 (taken) |
| Isodep | Minor conflict | No crypto product found. "IsoDep" is a real Android NFC class name (ISO 14443-4), so a developer audience may read it as hardware | No match | isodep.xyz, .finance, .money, .com: NXDOMAIN (likely free); getisodep.com NXDOMAIN (likely free) | user `isodep` free (404) | @isodep: 404 (not confirmed free) |
| Sondel | Minor conflict | No crypto product found. Sondela/Sondelaxxx appear as South African township-business apps, not crypto. Not a common English word | No match | sondel.xyz, .finance, .money: NXDOMAIN (likely free); sondel.com taken; getsondel.com NXDOMAIN (likely free) | user `sondel` taken (profile page exists, 0 relevant repos) | @sondel: 200 (taken) |
| Fathm | Minor to moderate conflict | No crypto product found. "fathmm" is an established bioinformatics tool (HAShihab/fathmm), so a technical reader may hear it there | No match | fathm.xyz, .finance, .money: NXDOMAIN (likely free); fathm.com taken; getfathm.com NXDOMAIN (likely free) | user `fathm` taken (profile page exists, 0 relevant repos) | @fathm: 200 (taken) |
| Depthra | Minor to moderate conflict | No crypto product found. "Depthra" is a groundwater-monitoring project (github.com/depthra-devs/depthra) and has a 2nd repo set for a frontend; the name is in use in a dev context. Close to "depth", which fits a depth-of-liquidity pitch | No match | depthra.xyz, .finance, .money: NXDOMAIN (likely free); depthra.com taken; getdepthra.com NXDOMAIN (likely free) | user `depthra` free (404), but org `depthra-devs` is in use | @depthra: 404 (not confirmed free) |

## Notes (round 2)
- Strongest fit for a "depth" pitch is Depthra, but its GitHub org name and groundwater project make it the most crowded of the five. Verify before use.
- Bathom, Isodep, Sondel and Fathm: no crypto product found in search, but every .xyz/.finance/.money variant returned NXDOMAIN, so the domains are likely open. Only the .com and X handles are blocked for Bathom and Sondel, and the .com for Fathm.
- None of the five appear in docs/research/raw/competitor-list.md (case-insensitive grep, 0 hits).
- Not checked: trademark registries, token scans (CoinGecko, DexScreener), app stores, and whether X handles like @isodep or @depthra are real but dormant (404 is not confirmed availability).

# RED-TEAM (Phase 9, 2026-11-29)

## Fixed in the docs (logged D13-D16)
1. **Recentre was impossible** after a ±1% band left range (vault holds one token; $50 swap cap + 50 bps centre rule). `rebalance` now carries one bounded ratio swap (ARCHITECTURE 4.3, PRD S-VAULT-4b, plan T03).
2. **`l_min` $150 > a $100 deployment**: no block could ever count. Now $100 and at most 75% of notional.
3. **`npx bathom-verify` implied an npm publish**. Now `npm run verify -- <uid>` from a clone.
4. **Payer needs mainnet HSK** for EAS attestations, not only QA USDC.
5. Pitch Q16 added: "11 swaps in 7 days, who benefits?"

## Open (need a decision)
- **HSP egress IP from Render.** Dedicated static outbound IPs need Render Pro+ at $100/month (verified, raw/redteam-facts.md). Options: Render's shared regional outbound ranges added as sheet rows (free; HSP may not accept ranges, `unverified`); a ~$5/month VPS with a fixed IP running only pay-agent; or pay-agent on the home PC (<home IP>, already on the sheet; dynamic IP and uptime risk).
- **Supabase plan.** Free pauses after 1 week of inactivity; our agents write every block, and the window is 11-29 to 12-06. Free likely suffices (`unverified` whether writes count as activity); paid is $25.
- Unverified and only answerable by organisers: BUIDL cover sizes, video length/host, two tracks on one BUIDL, pitch slot length.

## Ambition check
Against the Phase 2 pick: every grand-prize-level item is still Must or planned (mainnet vault, live feed, tx per safety claim, re-runnable meter, 3+ HSP payments incl. partial and zero, fork tests, honest scope, site/X/roadmap). The oracle-divergence arb is Must (T34). The open market stays Should. Nothing was cut without approval. What did change, with approval, is the size of the magic moment: 0.445% to about 0.31% instead of 9% to under 1%. A judge could call it "basically a V3 LP manager (Arrakis/Gamma) plus an SLA". The answer has to be on screen: who measures (the payer), from what (the pool), and with what proof (EAS + verify).

**Under-built for the demo:** the idle-liquidity story has no picture. A liquidity-by-price chart (pool liquidity per tick range, full-range flat vs our band as a spike, with/without toggle) is the one visual that makes "about 1% is near the price" obvious in 3 seconds. Data and math already exist (`packages/meter`, `/api/ticks`). About 2 h. Proposed for Phase 10.

**Over-engineering to cut if time runs short (implementation only):** F9 over-cap approve UI (T42) can become a DB flag + CLI approve; operator auth (T28) stays because the console writes params.

## Mock judging
Judges are not named; personas from RECON section 4. Scores are out of 10 per rubric criterion (completeness / clarity / technical / implementability).

| Judge persona | Likely score | vs top 3 (Flow, InvoiceGuard, Kairox) | Biggest criticism |
|---|---|---|---|
| HSK Chain eng/BD | 7 / 7 / 9 / 9 | Only entry that changes a public pool's depth on mainnet; Flow has more tests but is on testnet | "$200 is a toy. Who is the real market maker?" |
| HSP / HashKey On-Chain product | 8 / 7 / 8 / 7 (if HSP live) or 6 / 7 / 8 / 5 (mocked) | InvoiceGuard has 30 real HSP payments and the best UX; ours computes the amount from on-chain evidence, which none do | "You pay yourself, on testnet. Where is the second company?" |
| HashKey Capital investor | 7 / 6 / 8 / 7 | Fits "bounded autonomy" better than chat-to-trade entries | "HSKSwap is $1M. What's the market, and will MMs accept per-block pay?" |
| Organiser (Pentabase) | 6 / 7 / 8 / 8 | Roadmap, site, socials planned; Kairox has a 3-min judge path we must match | "Solo, 52 tasks. Will it all be there?" |

## Re-score
Completeness 7, logical clarity 7, technical rationality 9, practical implementability 8 (HSP live) or 6 (mocked). **Weakest: logical clarity** (two agents, a pivot, bps and ticks on the public page) **tied with completeness** (solo scope).
- Raise clarity: the liquidity-by-price chart; a three-sentence problem on the hero; no ticks or bps on the public view (USD and % only); the pitch opens on the chart.
- Raise completeness: M1 by 11-30 12:00 is non-negotiable; cut order is S4-S1, then T42 UI, then T34 arb live (logic stays).
- Raise implementability: get HSP live (egress decision above) and run 24 h unattended before submission.

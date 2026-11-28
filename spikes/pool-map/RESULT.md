# HSKSwap pool map, 2026-11-28, head 30.77M

Run: `npx tsx scan.mts` (raw `out.json`). Pools from Blockscout factory logs (one page, 18 PoolCreated; no pagination). Impact = QuoterV2 sell of non-stable, fee excluded, vs mid.

| Pool | Pair | Fee | TVL | ±2% depth | $200 impact | 7d swaps |
|---|---|---|---|---|---|---|
| 0x4ff5..05dC | WHSK/USDT | 0.3% | $834k | $8.3k | 0.048% | 780 |
| 0xd9EA..449A | WBTC/USDT | 0.3% | $89k | $0.88k | 0.445% | 11 |
| 0xb92b..4C16 | WETH/USDT | 0.3% | $83k | $0.82k | 0.479% | 66 |
| 0x4ade..0aEa, 0xf5cb..c7, 0x024f..22Cc | WHSK vs A/B (junk) | 0.3-1% | $1-3k each | <$30 | ~100% | 0 |
| 0xE4ba..a0c, 0x5199..394F, 0x4E38..D36B | B/A/KUBIM vs USDT (junk) | 0.3-1% | n/a (dust balances) | n/a | ~100% | 0-2 |
| 8 more (CRCLs, AAPLs, TSLAs, NVDAs, QQQs, USDC.e x2, B/A x2) | | | $0 / empty | 0 | n/a | 0 |

Total 18 pools. Only 3 are alive. Stock tokens and USDC.e pools are empty since June/July. Every live pool is a single full-range position (2 to 8 initialized ticks), so ±2% depth is about 1% of TVL.

## Shortlist (WBTC/USDT, WETH/USDT; the rest is spam or empty)
$200 sell impact (fee excluded) with an extra +-2% position:

| Pool | now | +$25 | +$50 | +$500 |
|---|---|---|---|---|
| WBTC/USDT | 0.445% | 0.435% | 0.425% | 0.302% |
| WETH/USDT | 0.479% | 0.466% | 0.453% | 0.304% |

$25-50 buys about 0.01-0.025 points (2-5%), measurable only in the quoter, not to a user. $500 cuts impact by about 33%. $1,000 sells cost 2.2-2.4%, so size is where thin pools hurt.

## Reference sources
- WBTC, WETH: no deeper on-chain pool exists on HSKSwap. They are priced only against USDT here, and the pools are small and can be moved. A reference must be off-chain (CEX/Chainlink-style feed on another chain) or an APRO feed if one exists for them (not checked). Do not use these pools as their own reference.
- WHSK: deep pool above ($834k), though 1% of it is within +-2%. APRO WHSK feed exists but is sparse and "No access" from contracts (see depth-meter).

## Gotchas
- Step 4 (HyperIndex, WoofSwap, DODO) skipped: no factory addresses found quickly; search returned nothing useful.
- Last-swap for pools silent over 7d came from Blockscout logs (first page only). Latest swaps: WHSK 11-28, WBTC/WETH 11-27, B/A pools 09-03.
- My TVL prices non-stables from their own pool vs USDT, so junk-token TVL is meaningless (A/KUBIM show absurd values); WBTC $59.1k, WETH $1,670 are pool-implied, unverified against a market.
- WBTC pool had 0 swaps in the last 24h, WETH 0 too; WHSK 99.
- Quoter matched own v3math on every live pool ($200 and $1000).

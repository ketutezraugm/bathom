# PRODUCT

Status: approved at the Phase 3 gate (2026-11-28).

**Name: Bathom** (bathy- "deep" + fathom "to measure depth"). Team name and HSP `merchant_name`: `Bathom` (exact, everywhere). Handles: bathom.xyz, @bathomxyz, GitHub org `bathom-xyz` (bare handles taken).
**Tagline:** Liquidity for HSKSwap, paid for by the block it was there.
**Story update (2026-11-28, Phase 4 spikes):** HSKSwap isn't empty, it's idle: about $1M in full-range positions, about 1% near the price. Demo pool is WBTC/USDT. See docs/plans/DECISIONS-SUMMARY.md.
**Motto:** Pay for the depth that was there.

## What it is (one line)
A market-making agent that keeps liquidity in HSKSwap pools inside on-chain limits, and a client payment agent that measures that liquidity from the pool and pays for it through HSP, block by block, only for what was there.

## Context profile

| | |
|---|---|
| **Users** | (1) **Client operator**: a token project's treasury person who hired the MM and wants to know "did we get what we paid for". (2) **MM operator**: sets the mandate, watches positions and PnL, adjusts via chat. (3) **Judge / public**: opens the live link cold, 30 seconds to 3 minutes |
| **Device, setting** | Laptop or desktop browser. The demo runs on a screen share or projector, so the hero numbers must read from across a room |
| **Session length** | Operators check in for minutes; the agents run 24/7 unattended. Judges stay seconds to minutes |
| **Information density** | Operator console: high (band, inventory, fills, fees, IL, mandate headroom, metering). Public view: low (one depth number, one price-impact comparison, a live feed) |
| **Cost of a mistake** | High. Real funds on mainnet and real payments. Every control shows its limit beside it; every parameter change is proposed, shown and confirmed; nothing moves money silently |
| **Density level** | Dense console behind a sparse hero view |
| **Interaction model** | Glanceable monitoring plus conversational control: chat proposes a change, the UI shows the diff against the mandate, the operator confirms. Keyboard-friendly; no touch-first patterns |

## Name candidates (history)

Checks: `research/raw/name-check.md`.

| Name | Tagline | Motto | Why it fits |
|---|---|---|---|
| **Depthwise** | Liquidity for HSKSwap, paid for by the block it was there. | Pay for the depth that was there. | Says what it does on first read. Clear of crypto conflicts; .finance, .money, getdepthwise.com look free. |
| **Ballast** (minor conflict: a token listing; .finance/.money taken) | A market-making agent for HSKSwap, paid by the block it held depth. | Weight where the pool is light. | Ballast steadies a light hull, like liquidity steadies a thin pool. Slightly heavier to say. |
| **Sounding** (minor: no crypto product; sounding.xyz and @sounding taken) | Every block, the pool is sounded and the market maker is paid for what it held. | Take a sounding before you pay. | A sounding is a depth measurement at sea. It names the metering half best, the MM half less. |

Round 2 coined names (chosen from): Bathom, Isodep, Sondel, Fathm, Depthra. Dropped earlier: Plumb (live DeFi protocol and PLUMB token), Tidemark (Solana liquidity product, same niche).

## Voice and tone
- **Who's talking:** a trading-desk ops lead writing the shift log. Knows the numbers cold, states limits before results, never claims profit.
- **Plain, exact, numerate.** Short declaratives. Every number has a unit and a time. Blocks, bands, basis points, USDC.
- **Limits first.** "Can't exceed" and "paused" appear as often as "filled".
- **No hype words** (PLAYBOOK section 6 bans). No exclamation marks. No profit or APY claims.
- **Honest scope out loud:** "We run both agents in this demo. In production they belong to different companies."

## Sample copy

- **Hero:** HSKSwap holds about $1M, and about 1% of it sits within 2% of the price. On WBTC/USDT a $200 sell moves the price 0.45%. Our agent keeps liquidity within 1% of the 30-minute pool price, and your payment agent pays for it only in the blocks where it sat in the pool. (Numbers: spikes, 2026-11-28; re-measure before launch.)
- **Live feed line:** `12:04:10  Recentred to 58,710-59,890 USDT  30-min price moved 0.6%  tx 0x…`
- **Payment report:** `14:00-15:00  Depth within 2% held in 1,692 of 1,800 blocks (94%)  Owed 0.94 of 1.00 USDC  HSP payment-safe  tx 0x…`
- **Refusal:** `15:00-16:00  Market maker paused at 15:02  Depth held in 0 of 1,800 blocks  Paying 0. No order created.`
- **Mandate block:** `Range 5% wide. Mandate limit is 4%. The vault rejected it (tx 0x…).`
- **Stale data:** `Pool price is 1.6% off the 30-min average; the limit is 1.5%. Swaps paused until it settles.`
- **Empty state:** `No hours metered yet. The first report lands at the top of the hour.`
- **Chat reply:** `Widening to ±3% would use 75% of your width limit and cut expected fees by about a third. Confirm?`

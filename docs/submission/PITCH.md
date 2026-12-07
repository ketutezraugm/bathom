# PITCH

Two-minute script for Demo Day, then the judge Q&A sheet. The problem numbers are from the 2026-11-28 spikes; every other number is live, measured 2026-12-02 and 12-03, and matches the Slides deck. The pitch follows the PRD magic moment: sell $200 of WBTC, see impact with and without Bathom, watch a recentre with a reason, read the hourly report, see a paused hour pay 0. Slot length is `unverified`; this script is 120 s.

## 1. Script (120 s)

| Time | Section | On screen | Say |
|---|---|---|---|
| 0:00-0:15 | Problem | Slide 1, then the `/` hero. Two numbers: about $1M, about 1% | "HSKSwap holds about a million dollars. About 1% of it sits within 2% of the price. On WBTC/USDT, a $200 sell moves the price 0.45%. The liquidity is there, but it's idle." |
| 0:15-0:35 | Magic moment | Type "sell $200 of WBTC". With and without Bathom shown side by side; drag the slider | "Here is the same sell with our position in the pool: 0.333%, down from 0.442%. The number is computed from the pool's own tick data. Our position is 0.2% of the pool's value." |
| 0:35-0:55 | The market-making agent | Feed: the latest recentre line with its reason and tx; click through to Blockscout | "An agent keeps a band within 1% of the 30-minute price and recentres when the price nears an edge. This is chain 177, real funds, $165." |
| 0:55-1:10 | Limits | Mandate line with the reverted tx; kill switch and `trip()` | "The vault has a mandate: band no wider than 4%, notional under $250. We sent it a 401-tick band on purpose, one tick over the cap. The vault reverted with BandTooWide, here is the tx. Anyone can trigger the stop-loss. The agent can't withdraw." |
| 1:10-1:35 | The payment agent | Hourly report row; then the HSP status | "The client's agent replays every block from a public RPC. This morning BTC fell out of our band and we re-minted at 06:36, so in the 06:00 hour our depth was there in 702 of 1,800 blocks. It owes 39% of the retainer and pays it through HSP. HSP runs on the QA testnet; the vault is on mainnet." |
| 1:35-1:50 | Zero-pay hour and verify | Zero-pay row `Paying 0. No order created.`; terminal with `bathom-verify` | "On 2 December the owner paused the vault for the 13:00 UTC hour. When the market maker is paused, the owed amount is 0 and no order is created. Don't take our word for any of it: `npm run verify --` re-runs the hour and exits 1 on a mismatch." |
| 1:50-2:00 | Close and scope | Slide with the honest-scope line, the URL | "We run both agents here. In production they belong to different companies. Pay for the depth that was there. bathom-web.onrender.com." |

Rehearsal rules: one number per sentence, no profit claims, say the HSP testnet split out loud. If a live element fails, switch to `?demo=1` and say so (LAUNCH section 2).

## 2. Judge Q&A

Rule for every answer: limit first, result second. Where something is unmeasured, say so.

**1. How is this different from Flow?** (Flow, `AceVikings/horizon-hack-flow`, the strongest Track 1 competitor in our scan: a 16-tool MCP trading environment with a PolicyVault that can trade and never withdraw, 148 contract tests.)
Flow gives an LLM a trading environment with a vault that can't withdraw. That shape, a guardrail vault around a trading agent, is in 20 or more entries, and we use it too, as a component. Our difference is what the agent does: it supplies depth instead of taking trades, and a second agent pays for that depth by measured block. Flow was on testnet at our 11-28 scan `[NEED: re-check at Phase 11 re-scan]`; ours holds real funds on mainnet. We have not matched their test count: we have 231 unit and 34 fork tests.

**2. Why not just a bigger full-range LP?**
It works, but wastes capital. Full-range capital is spread across all prices. On WBTC/USDT $500 at plus or minus 2% adds about what $50k of full-range adds near the price. A bigger full-range position means a bigger deposit for the same depth where trades happen. The catch for us: concentrated liquidity needs recentring, and that costs gas and carries impermanent loss, so we cap it.

**3. Can the market maker fake depth?**
The payment agent reads the pool, not a report from the market maker. Depth counts only if the position sits in the pool at that block, inside the band, measured by the same V3 math as the quoter. A maker could still try to hold depth only at sampled moments, so we meter every block, about 1,800 an hour; pulling liquidity right after a trade shows up as missed blocks.

**4. What stops the agent from draining funds?**
The contract. The operator key can only call `rebalance` and `swap`. Withdraw, pause and mandate changes are owner-only. Notional is capped at $250, swaps at $50 with a cooldown, and post-swap price must stay within 150 bps of the 30-minute TWAP. The language model has no signer at all. The remaining risk is loss inside those caps, which is bounded at $250 and shown on the page.

**5. Why EAS?**
Metering belongs to the payer, so we did not want a custom registry to build and audit. EAS is predeployed on the chain at `0x4200...0021`. One attestation per hour gives the verifier a stable ID to start from. EAS proves what was claimed, not that it is true; truth comes from re-running the meter.

**6. Why is HSP on testnet while the vault is on mainnet?**
HSP payments run on the QA testnet; mainnet is not offered for this. The organisers' Q&A (Q25, Q30) says this split is accepted. We label it on every payment line. It means no real money moves through HSP in our demo, only through the vault.

**7. What if APRO is stale?**
It often is: 0.5% deviation, 24-hour heartbeat, 12 hours stale when we tested. So the vault does not read APRO at all. APRO also blocks contract readers unless whitelisted. The on-chain reference is the pool's 30-minute TWAP. APRO is an off-chain fair-value signal for the agent's arbitrage rule, and when it is stale or off, that rule skips.

**8. Who pays gas?**
The operator wallet pays for rebalances and swaps. The pay-agent wallet pays for attestations and HSP submission. Both are alerted below 7 days of gas. A rebalance costs about 573k gas and a mint about 611k, so recentring has a real cost `[NEED: measured HSK cost per day]`. We have not shown that fees cover it. We do not claim profit.

**9. Does your own position move the price enough to matter?**
On WHSK/USDT no: $200 on $835k changes impact by about 0.001 points. So the demo moved to WBTC/USDT. There $500 at plus or minus 2% cut impact from 0.445% to 0.302% in our model. Live, with $168 at plus or minus 1%, a $200 sell went from 0.442% to 0.333% on 2 Dec, a 25% cut. Had the measured cut been under 20% we would have tightened the band.

**10. Can the TWAP be manipulated on an $89k pool?**
Partly. The defences are the 30-minute window, the 50 bps centre limit, the swap cap and `trip()`. An attacker can push the TWAP and force a pause, which we accept: it costs us uptime, not funds. The reference could be pushed enough to shift where we centre; that is bounded by the 400-tick width and $250 notional.

**11. Is the metering reproducible by me?**
Yes. `npm run verify -- <UID>` fetches the attestation, the signed terms and the block range from a public RPC and prints attested and recomputed values. It exits 1 on mismatch. Limits: public RPC `getLogs` caps at 5,000 blocks, so a full hour took 96.7 s in our recorded run.

**12. Is the agent a language model?**
Not for anything with money. A deterministic policy decides recentres and swaps. Claude only answers questions and proposes parameter changes, which the server validates, clamps to the mandate and shows as a diff for confirmation. Mandate changes need the owner's wallet signature. Our 25-case eval, including injection cases, scored 23 of 25 with 0 cap breaches.

**13. Is HSP live in your demo, and does a plain EOA work?**
Live. By 12-03 07:00 UTC, 19 metered hours had paid through HSP and reached payment-safe on its QA testnet (Sepolia USDC); the three hours that owed 0 created no order. The first payment was tx 0x36ab2541…2215. We had a 403 until our IPs were allowlisted. On the EOA question, a third-party repo reports 14 payments from plain EOAs; HashKey has not confirmed that to us.

**14. Why would anyone use this instead of hiring a market maker the usual way?**
We don't know yet, and we have `[NEED: N]` people's feedback to show for it. The first buyer we would pitch is whoever funds liquidity incentives on HSKSwap today: token projects and ecosystem programs that pay LPs with no check on where the liquidity sits `unverified`. The case is that a client could verify the retainer. The market maker's case is a payment tied to depth rather than to a promise. A client with no way to check depth today can't make that trade. Whether makers accept per-block pay is untested.

**15. What did you get wrong?**
The premise. We believed HSKSwap was nearly empty because two data sites said so. The chain said $1M, mostly idle. We rewrote the story after a day of measurement. It is in the write-up.

**16. WBTC/USDT had 11 swaps in 7 days. Who benefits from depth nobody trades against?**
Fair. Today, almost nobody. Depth comes before volume: a router sends size to the pool that can take it, and $89k sitting full-range takes a $200 sell at 0.45%. Our terms pay for depth being available in each block, like an uptime SLA, not for volume. Our own arbitrage trades are the only regular flow we can point to, and we say so.

**17. Has the agent ever recentred on its own?**
Not successfully yet, and we say so before you find it in the feed. The agent decides each recentre and sends it through the vault, which checks the mandate. A known bug in how it sets the mint minimums makes those mints revert when its own ratio swap moves this thin pool by more than 1%. Every revert was simulated, so no gas was lost. The three positions so far were minted by hand with the same vault call and the same checks. The fix is to set the minimums from the price after the swap.

# WIN ASSESSMENT (Phase 10, 2026-11-29)

No grand prize exists; our "grand prize" is 1st in both tracks (6,000 USDT). Field: about 48 Track 1 repos (strong top: Flow, Krono/AEGIS, Kairox), Track 2 led by InvoiceGuard (mainnet ledger, 30 real HSP payments, 3rd in India) and bountypilot. Limited demo slots, in-person Seoul pitchers first.

| Outcome | Probability | Why |
|---|---|---|
| Selected for Demo Day | 55% | Mainnet vault + live page clears the selection bar; online slot risk and solo completeness pull it down |
| Track 1 top 3 | 40% | Only entry changing a public pool on mainnet, real arb + stop-loss + chat; Flow out-engineers us on tests |
| Track 1 1st | 18% | Needs the full M1 + M2 live and a clear story; small numbers cap the wow |
| Track 2 top 3 | 35% if HSP live by 12-01, 10% if mocked | Amount computed from on-chain evidence is unique; InvoiceGuard has the better UX and more payments |
| Track 2 1st | 15% (live) / 3% (mocked) | "You pay yourself" is the open criticism |
| 1st in both | about 4% | Correlated, but both need everything working |

Biggest risks: HSP not live; solo scope (52 tasks); a judge reading it as "an LP manager plus an SLA"; self-dealing between our two agents.

## Levers (ranked by odds gained per hour)

| # | Lever | Effect | Cost | Recommend |
|---|---|---|---|---|
| L1 | HSP live with 3+ real metered payments by 12-01 (incl. one partial, one zero) | Track 2 top-3 odds 10% to 35% | VPS 1 h, QA USDC, sheet ✅ | **Adopt** |
| L2 | **Outside client**: one person outside the team runs the open-source pay-agent with their own key against our signed terms for one hour, and their MeterHour + HSP payment appear on our page | Answers "you pay yourself", the top Track 2 criticism | ~2 h (a `client:quickstart` doc + script), one recruit | **Adopt** |
| L3 | 24-48 h public run history (promote S1 to Must) | Proves unattended operation; it was in the Phase 2 grand-prize list | 2.5 h | **Adopt** |
| L4 | Daily progress posts on X + simple site at bathom.xyz + roadmap | Organisers named these as tie-breakers (Q13) | 20 min/day, domain cost | Adopt (human) |
| L5 | Bolder: open liquidity market (S4) with a second MM strategy and reputation from MeterHour history | Moves it from "an LP manager" to "a market for verified depth" | 3-5 h | Only if M2b is done by 12-01 evening |

## Human-only actions
- Telegram: recommended-products list, BUIDL cover sizes, video length/host, two tracks on one BUIDL, pitch slot length, APRO contract whitelist. Ask today.
- Attend any HSP or HSK Chain office hours or workshops before 12-02; ask HSP what they want to see in Track 2.
- Recruit 5-10 testers from HSK community channels (never other teams), and the L2 outside client.
- Create @bathomxyz on X, register bathom.xyz, post progress daily.
- Create the VPS account; fund the fresh mainnet wallet ($100-200 + HSK gas) and the payer (QA USDC + a little mainnet HSK).

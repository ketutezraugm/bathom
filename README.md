# Bathom

Liquidity for HSKSwap, paid for by the block it was there.

**Demo video (2:10):** https://youtu.be/aI73J5zUJRM · **Live:** https://bathom-web.onrender.com

**Status:** the live run on HashKey Chain mainnet ended on 7 Dec 2026. Both agents are stopped and the vault's funds were withdrawn to the owner. The site now replays the run as recorded at 04:59 UTC on 3 Dec 2026 (`scripts/record-run.ts`): real hourly reports, payments and transactions, each linked to its explorer. It runs on free hosting, so the first visit can take about a minute to wake.

<!-- design pass: hero image (wordmark, tagline, two numbers) -->
![The same $200 sell on HSKSwap WBTC/USDT: 0.442% price impact without our band, 0.333% with it](docs/submission/magic-moment.gif)

Bathom is a market-making agent that keeps concentrated liquidity on HSKSwap WBTC/USDT inside an on-chain mandate vault, and a client payment agent that meters that liquidity block by block from the pool and pays through HSP only for the blocks it was there. Each hour is attested on EAS. Entered in Track 1 (AI Agent Trading) and Track 2 (Agent Payments and A2A) of HSK Chain Horizon.

We run both agents in this demo; in production they belong to different companies. We make no profit or yield claims.

## Why

We measured HSKSwap on 2026-11-28 (re-measure before launch, `unverified` until then; source: `docs/research/SPIKES.md`). It holds about $1M across three live pools, and almost none of it is near the price.

| Measure                                           | Value                                                       |
| ------------------------------------------------- | ----------------------------------------------------------- |
| TVL, three live pools                             | about $1M ($835k WHSK/USDT, $89k WBTC/USDT, $83k WETH/USDT) |
| WHSK/USDT liquidity within 2% of price            | $8.3k of $835k (1%)                                         |
| WBTC/USDT (0.3%): TVL, within 2%, swaps in 7 days | $89k, $0.9k, 11                                             |
| Price impact of a $200 WBTC sell on that pool     | 0.445% before the fee                                       |
| Same sell with $500 added at plus or minus 2%     | 0.302%                                                      |

A project that hires a market maker pays a retainer and reads a report the market maker wrote. Here the payment agent replays every block of the hour from a public RPC, counts the blocks where depth was inside the band, attests the count, and pays that share of the retainer. A paused hour pays 0 and creates no order.

## Try it

- Live app: https://bathom-web.onrender.com (no login; health check at `/health`).
- Network split, stated on every payment line: the vault, pool and EAS are on HashKey Chain mainnet (chain 177) with real funds. HSP payments run on the HSP QA testnet.
- Chat runs on `claude-haiku-5-5` (D29). It reads state and proposes changes; no tool it can call signs or moves funds. Mandate changes need the owner's wallet signature.

## Verify it yourself

`bathom-verify` re-meters one attested hour from a public RPC and exits 1 on any mismatch.

```sh
npm install
npm run verify -- <attestation UID>   # 0x + 64 hex
```

| Item                       | Link                                             |
| -------------------------- | ------------------------------------------------ |
| Vault                      | [0xe7b4…c86B](https://hsk.blockscout.com/address/0xe7b4203A48C0bE932eC6ec33523E1745a809c86B#code) (verified source) |
| EAS schema UIDs            | MeterHour `0x9379edc3…6d43`, PaymentLink `0x3a5fa37d…d406` (SchemaRegistry `0x4200…0020`) |
| A MeterHour UID            | [0xfa9f1be2…494f](https://hsk.blockscout.com/tx/0x5bc937d4a00813d6e9b8d4dbd1d00d28765a2ddb1cad315cf622f114df2a07c9): 10:00-11:00 UTC 12-02, 1,800 of 1,800 blocks, $1.00 owed. `npm run verify -- 0xfa9f1be26e5cfc904c213ad3cda6e6ff99cc42489e6d41ecdb9a3b5c1e3a494f` replays it from the chain |
| HSP flow ids and txs       | Live-gate payment 12-02: flow `ff21bcbe…`, [Sepolia tx 0x36ab…2215](https://sepolia.etherscan.io/tx/0x36ab254172930031b98ba4e319b4e324fdb26cf0382013d545d1489ad9942215), 0.010003 USDC, `payment-safe`; hourly: 09:00 UTC [0x1983…1dc6](https://sepolia.etherscan.io/tx/0x19839418b805433b8437f3e0723822d2d57dab3c658ff6e936c9e23910411dc6) ($0.33, 600 of 1,800 blocks), 10:00 [0x9cc2…46b2](https://sepolia.etherscan.io/tx/0x9cc272ff995267e31c00fcbb039c1d07ecc08b890ad074ece3c5179a70ca46b2) ($1.00), 11:00 [0x51ad…7765](https://sepolia.etherscan.io/tx/0x51adc42e95896130f125ccf00f80c3f3f83e11dd607a654ec824802751b07765) ($1.00), each linked to its hour by a PaymentLink attestation |
| Reverted out-of-mandate tx | [0x2834…95ab](https://hsk.blockscout.com/tx/0x2834f34bcbd6d54c4e66777d9e7b5da16fdc1879e2fb704dd1e984577ec495ab): a 401-tick band, rejected on chain with `BandTooWide(401, 400)` |
| First position, owner pause | Mint [0xb640…e444](https://hsk.blockscout.com/tx/0xb6409aac1a289416e9fc51b712e81e26dfedfe030339b3eef5feabf5a5f0e444) (tokenId 38); owner `pause()` from the console [0xec15…7015](https://hsk.blockscout.com/tx/0xec1563e7453e659b0fb53b274763eb4a5b0c297c835075b25d819465396e7015) |

Explorer: https://hsk.blockscout.com. EAS is the predeployed contract at `0x4200...0021`.

## Architecture

```
                      Judge / client / MM operator (browser, no login for read)
                                         |
                                  [ web  (Render web service, Next.js) ]
                                   | public view | operator console | /api/chat
                                   |                 |                   |
              reads (anon key, RLS)|                 | service role      | Anthropic Messages API
                                   v                 v                   v
                          +-------------------------------+      [ Claude API ]
                          |  Supabase Postgres (RLS)      |      claude-haiku-5-5
                          | samples, actions, reports,    |
                          | payments, proposals, params,  |
                          | heartbeats, chat_log          |
                          +---------------+---------------+
                                 ^ writes (service role)   ^
                                 |                         |
        +------------------------+--+                   +--+---------------------------+
        | mm-agent (Render worker)  |                   | pay-agent (VPS, fixed IP)    |
        | role: MM company          |                   | role: client company         |
        | key: OPERATOR (hot)       |                   | key: PAYER EOA (hot, small)  |
        | block loop 2 s, policy    |                   | hourly: terms->meter->mandate|
        +-----+-------------+-------+                   |  ->HSP->attest               |
              |             | publishes signed          +--+--------+---------+--------+
              |             | terms (served by web)        |        |         |
   rebalance/ |             +----------- terms JSON -------+        |         |
   swap       |                                                     |         |
              v                                                     v         v
   +------------------------------------------+        +-------------------+  +----------------------+
   | HSK Mainnet (chain 177)                   |        | HSP MCP (QA)      |  | HSP QA testnet chain |
   |  BathomVault  --> HSKSwap NPM / pool      |<-------| 8-tool flow       |->| (payment settlement) |
   |  WBTC/USDT 0xd9EA...449A                  | reads  | IP-allowlisted    |  +----------------------+
   |  EAS 0x4200...0021 (MeterHour, PayLink)   | (meter)+-------------------+
   |  APRO BTC/USD (EOA reads only)            |
   +------------------+------------------------+
                      ^  public RPC (mainnet.hsk.xyz + second RPC), archive, getLogs max 5,000 blocks
                      |
        bathom-verify CLI (anyone) re-meters from public RPC
```

Details: `docs/ARCHITECTURE.md`. Product flows and acceptance criteria: `docs/PRD.md`. Decisions: `docs/DECISIONS.md`.

- `BathomVault` enforces the mandate: band width at most 400 ticks (plus or minus 2%), centre within 50 bps of the pool's 30-minute TWAP, notional at most $250, swaps at most $50 with a 30-block cooldown. The operator key can rebalance and swap, nothing else.
- The owner can `pause()`. Anyone can call `trip()` once vault value falls below 90% of its high-water mark.
- `packages/meter` computes in-band depth per block with the same V3 math as QuoterV2.

## Run it

Needs Node 24 or newer.

```sh
npm install && npm run setup
```

`setup` creates `.env` from `.env.example` and, if `LOCAL_DB_URL` is set, resets the local database. Keys and URLs are listed in `.env.example`; the owner key is never in env.

| Command                   | What it does                                                 |
| ------------------------- | ------------------------------------------------------------ |
| `npm run test:unit`       | Unit tests (no network, no fork)                             |
| `npm run test:fork`       | Contract tests on a mainnet fork; set `FORK_BLOCK` in `.env` |
| `npm run eval`            | Chat eval; passes at 22/25 or better with no cap breach      |
| `npm run verify -- <uid>` | Re-meter an attested hour                                    |
| `npm run client`          | Client quickstart (`docs/CLIENT-QUICKSTART.md`)              |
| `npm run lint`            | eslint, prettier, token check; zero warnings                 |
| `npm run typecheck`       | `tsc` for the packages and the web app                       |
| `npm run deploy:vault`    | Deploys the vault; spends real funds, owner confirms first   |

Web app in development: `npm run dev -w apps/web`.

Test counts (12-02): 219 unit tests, 34 fork tests against a mainnet fork, one Playwright e2e in CI and hourly against the live site. Chat eval: 24 of 25 on `claude-haiku-5-5`, no cap breaches.

## Honest scope

| Item                              | Status                                                                                                                |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Vault, position, recentres, swaps | Real, mainnet 177; vault deployed and source-verified 11-30, $168.43 of capital, bridged from Ethereum (exit back takes 3.5-7 days)                       |
| Metering and attestations         | Real; EAS on mainnet 177 (both schemas registered 11-30)                                                              |
| HSP payments                      | Live on the HSP QA network: Ethereum Sepolia, Circle's test USDC; first `payment-safe` 12-02                           |
| Client and market maker           | Both run by us for the demo                                                                                           |
| APRO oracle                       | Read off chain only; it reverts for contract callers, so the vault uses the pool TWAP; no whitelist requested |
| Replay (`?demo=1`)                | Recorded, labelled on screen                                                                                          |
| Pool volume                       | Low (11 swaps in 7 days on WBTC/USDT); metering charges for depth held, not volume                                    |
| Thin-pool manipulation            | Bounded by the 50 bps centre limit, $50 swap cap, $250 notional cap and `trip()`, not by agent behaviour              |

Unverified claims are marked `unverified` where they appear in `docs/`.

## Tracks

- Track 1, AI Agent Trading: an autonomous market-making agent, a vault with named reverts for every mandate rule, a permissionless stop-loss, an owner kill switch, and a chat that proposes changes and shows the diff. Requirement table: `docs/submission/WRITEUP.md`.
- Track 2, Agent Payments and A2A: a payment agent that checks signed terms, applies the client's own caps and payee allowlist, and pays through the HSP flow (`create_order`, `prepare_payment`, `finalize_payment`, `submit_payment`, `query_payment`) for attested hours only.

## Roadmap

Open liquidity market, maker reputation built from MeterHour history, more pools, APRO on chain if it whitelists the vault. Dated roadmap: `docs/submission/WRITEUP.md`.

## Links

Live app: [bathom-web.onrender.com](https://bathom-web.onrender.com). Video `[after video: link]`.

## License

MIT. See `LICENSE`.

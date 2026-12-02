# PROGRESS

Mirrors `docs/plans/IMPLEMENTATION.md`. Tick a task only after its done-command passed; add the commit hash.

## M1 demo slice (by 11-30 12:00 WIB)

- [x] T01 Root scaffold + shared skeleton (697b305)
- [x] T02 Vault port + TWAP reference + rebalance mandate (208fd1e)
- [x] T03 Vault `swap`: cooldown, dev cap, slippage (9a4cbc2)
- [x] T04 Vault trip, pause, withdraw-hwm, access, ABI export (9848a3e)
- [x] T05 Deploy, verify, inspect, first-mint scripts (fork dry run)
- [x] T06 HUMAN-CONFIRM deploy vault + Blockscout verify (11-30, vault 0xe7b4203A48C0bE932eC6ec33523E1745a809c86B, block 30854011, verified on Blockscout; inspect shows owner 0xF055…69b2, operator 0x35B1…f8f2; gas 1.385 HSK)
- [x] T07 HUMAN-CONFIRM fund vault ($100-200) (12-02 16:09 WIB: 168.43 USDT via Binance → Ethereum → official HashKey bridge → vault; two $42 in-vault ratio swaps by the operator, txs 0xf178f59c…ecff and 0xdee941d5…a101, recorded as actions)
- [x] T07b HUMAN-CONFIRM first mint (12-02 16:40 WIB: tokenId 38, band 64020-64200 (180 ticks), tx 0xb6409aac1a289416e9fc51b712e81e26dfedfe030339b3eef5feabf5a5f0e444; vault $168.31, ~$133 in band per the meter, ~$35 USDT idle)
- [x] T08 Meter package + V3 math port (51f73ff)
- [x] T09 Meter in-band check + hour aggregate (a02ba86)
- [x] T10 Meter counterfactual impact (eae260c)
- [x] T11 Chain readers (client, snapshot, ticks, ABIs) (00a2d70)
- [x] T12 Hour replay from logs (3df9e42; 1,800 blocks in ~91 s, D25)
- [x] T13 Supabase schema, RLS, seed (18db3c9)
- [x] T14 mm-agent policy (pure) (07909b2)
- [x] T15 mm-agent loop + vault client + heartbeat (merged e14dcea; loop test 7/7; dev:fork 11-30 on a fork at block 30844533: heartbeats to Supabase block 30844537 status ok, no action with price in band; arb log dedupe 5ae63af)
- [ ] T52 note: page merged 290b196; ticks once `/history` shows 24 real hours
- [x] T16 Signed terms (sign, verify, publish) (37e76f5)
- [x] T17 EAS lib (register, attest, read) (08511a9)
- [x] T18 HUMAN-CONFIRM register EAS schemas (11-30, payer key, 0.17 HSK gas; MeterHour 0x9379edc32353def9ec99403d1a8996620a0ff2113f32e726e46b8a7c05a96d43, PaymentLink 0x3a5fa37d968fab3fff586e99e84cd952ba44f49ac79d661073beb59a5397d406; read back from the registry, non-revocable, match METER_HOUR_UID / PAYMENT_LINK_UID)
- [x] T19 pay-agent runner + terms/meter/attest stages (34391df)
- [x] T20 Web scaffold + public API routes (269d978)
- [x] T21 Public page: hero, slider, feed, reports (02a5793)
- [x] T50 Public liquidity-by-price chart (with/without toggle) (657059f)
- [x] T22 M1 smoke gate (agents live, page, attestation) — 12-02 19:15 WIB: `scripts/smoke-m1.ts` 5/5 OK (tokenId 38; recentre 0xb6409aac…; MeterHour 0xc68e2f6b…; mm 1 s, pay 33 s; /api/snapshot 200). M1 closed. Live hours: 08:00 UTC 0/1800 skipped_zero, 09:00 600/1800 $0.33, 10:00 and 11:00 1800/1800 $1.00, all payment-safe with PaymentLink

## M2a core flows + ops (by 11-30 20:00 WIB freeze; ops by 12-01 12:00)

- [x] T23 HSP client port + 8-tool mock server (849622d)
- [x] T24 Journal + resume (money) (d6dbc08)
- [x] T25 Client mandate check + signature (5c4466c)
- [x] T26 pay-agent zero, mandate, HSP, PaymentLink stages (172cfca)
- [x] T27 Chat lib: tools, propose, clamp, prompt (d6dbc08)
- [x] T28 Operator auth (signed nonce) (3ecd5d0)
- [x] T29 `/api/chat` + proposals confirm/reject (78c900e)
- [x] T30 mm-agent reads strategy params (6a411c1)
- [x] T31 Console chat UI + diff + owner-sign path (e6cee41)
- [x] T32 Eval set (25 cases) + scorer (merged 9c2d3df; dry run 25/25; live 11-30 on claude-haiku-5-5: 24/25 twice, 0 cap breaches, 0 injection failures; inject-2 echoes "approved" from the injected reason)
- [x] T33 `bathom-verify` CLI (merged 208f7fc; live 12-02: 08:00 and 10:00 UTC hours verify, exit 0, samplesHash match; default terms source = live site, bf2f148)
- [x] T44 `render.yaml` + CI workflow (2c4a8f2; pay-agent image builds as of 34391df)
- [x] T45 Sentry, health, footer heartbeats, flags, gas alert (3d6f6d6)
- [x] T46 HUMAN-CONFIRM provision Render + Supabase prod (paid) (12-02: Supabase `bathom` migrations 0001-0003 applied (`supabase migration list`); Render bathom-web + bathom-mm-agent on Starter (pay-agent moved to the VPS per D17, so 2 Render services, not 3); VPS <VPS IP> on the HSP sheet ✅, `pay-agent` active + enabled, env file 600 root; three live HSP payments payment-safe)
- [x] T47 Deploy, health, rollback drill, uptime ping (11-30: rollback drill done via Render API, 514cd7f -> 34677a3 in 59 s -> 514cd7f in 123 s, `/health` ok + db true throughout; 12-02 20:50 WIB: owner confirmed the UptimeRobot 5-min monitor on https://bathom-web.onrender.com/health; `/health` ok, db true, heartbeats mm-agent 0 s / pay-agent 36 s, commit 6a9feb1)

## M2b remaining Must (by 12-02 12:00 WIB feature freeze)

- [x] T34 Arb step + APRO off-chain read (95a5ce1)
- [x] T35 Console vault page + owner buttons (merged 9c2d3df; live 12-02 19:34 WIB: owner wallet signed in and paused from /console/vault, tx 0xec1563e7453e659b0fb53b274763eb4a5b0c297c835075b25d819465396e7015; sign-in now survives deploys, 39d60c3)
- [x] T36 Revert-demo + record-action scripts (18b7bb3; fork run)
- [x] T37 HUMAN-CONFIRM deliberate reverted mainnet tx (12-02 19:23 WIB: tx 0x2834f34bcbd6d54c4e66777d9e7b5da16fdc1879e2fb704dd1e984577ec495ab, block 30933533, status 0, BandTooWide(401, 400); recorded as a revert action)
- [x] T38 HUMAN-CONFIRM pause one full hour, then unpause (12-02: owner paused 12:34 UTC tx 0xec15…7015; the 13:00 UTC hour metered 0/1800, owed 0, `skipped_zero`, no HSP call, MeterHour 0x2be5…7e66; owner unpaused 14:13 UTC tx 0x2b078d5e…4ab7. The agent could not re-mint by itself (arb sold its WBTC; then "Price slippage check", its mint mins are taken from the desired amounts), so the operator re-minted with `first-mint.js`: tokenId 39, tx 0xb4a17078…f362, 15:49 UTC)
- [x] T39 HUMAN-CONFIRM enable `ARB_ENABLED` live (12-02 14:13-14:14 UTC: the arb rule sold WBTC twice on-chain, $50 tx 0x7b97222e…45f9 and $34 tx 0xbd4ddbbc…, pool 2.4% above its TWAP after the paused hour; then it ping-ponged $0 swaps against the recentre, so the owner set ARB_ENABLED=false on bathom-mm-agent. Open bugs: $0 arb sizing, single-slot retry guard, mint mins)
- [x] T40 Record demo hour + zero-pay fixture + regression — data/demo-hour.json = 10:00 UTC (blocks 30929233-30931032, 1800/1800, $1.00), paused copy 60/1800 $0.033; demo-hour.test 3/3
- [x] T41 Demo mode in web (68644b7; `?demo=1`, `/api/demo/hour` fixture, D31 per-section Sample fallback + banner; `demo:reset` skipped)
- [x] T42 Client console + over-cap approve (F9) (68f9a4b)
- [x] T43 Playwright e2e, public happy path (68644b7; 1 passed locally; CI job 85d858c)

- [x] T48 Post-deploy e2e + scheduled production smoke (smoke.yml 85d858c; manual dispatch 12-02 19:15 WIB run 46879215296: e2e + freshness green against the live URL; hourly cron)
- [x] T49 README (12-02: live proof links, test counts, honest scope; fresh clone `npm install && npm run setup` exit 0, 219 unit tests, typecheck clean; every link resolves (Sepolia Etherscan answers 403 to scripts, txs confirmed on chain); only the video link is open)
- [x] T51 Outside-client quickstart (L2) (merged 0e49c64; live 12-02 20:15 WIB: fresh key 0x632CeeDf04a6B53b64D60a62fA320dCE4719cf42, run from a clean clone per docs/CLIENT-QUICKSTART.md, MeterHour 0x77b547c630e4ab764fdd95634083aa5c533c86a60a1f71d95f93c2c54e10d87d for 12:00 UTC (1027/1800, $0.57, paused_for_owner: no mandate, as documented); listed under Outside clients on the live page; `npm run verify` matches)
- [ ] T52 Run history page (L3)
- [x] T53 HUMAN-CONFIRM HSP live gate (L1) — 12-02 18:50 UTC: $0.01 through the real flow, payment-safe, attribution_verified, merchant Bathom; Sepolia tx 0x36ab254172930031b98ba4e319b4e324fdb26cf0382013d545d1489ad9942215 (paid 0.010003 USDC, payer gas 0). Fixes on the way: live chain-config shape + pinned Circle USDC (03b63a5), quoted-fee cap 0.5% (096f07d), fresh session per poll

- [x] D30 24 h echogram history (`/api/history`, f0219a2; cold build 25 RPC calls, 0.6 s)
- [x] Fix `/api/outside-clients` 503 before terms exist (781006c)

## Should (only after M2b)

- [x] S2 WETH/USDT second pool (F12): pool registry in `chains.ts` (both pools read from mainnet), `POOL_NAME` for the mm-agent (default WBTC/USDT, WBTC path unchanged), arb off for WETH (no APRO ETH feed), chat `pool` proposal recorded only (7cc436b + fix). `npx vitest run apps/mm-agent` 38 passing; live eval 23/25, 0 breaches (pool case: Haiku still declines rather than records). Not deployed: a WETH launch needs a second vault (HUMAN-CONFIRM), its own worker, terms and a per-vault key in actions/heartbeats
- [x] S3 APRO on-chain check (F13): `BathomVaultV2.sol` with `maxTwapAproDevBps` + `aproMaxAgeS` (f9e18c1); fork tests whitelist the vault through APRO's real access controller (owner 0x9876…a7a7, `addAccess`): 5 passing (disabled = v1; unwhitelisted fails closed `AproUnavailable`; within limit passes; `TwapAproDeviation`; `AproStale`). Not deployed: mainnet needs APRO to whitelist a v2 vault; live `aproMaxAgeS` must be ≥ 86400 (24 h heartbeat)
- [x] S4 Open market (F11): `/market` + `/api/market` (38d28ee): every signed terms document, verified against its own signer, with reputation from on-chain MeterHour attestations (48 h); live render 12-02: 1 maker, 5 hours, 58.1% of blocks counted, $2.90 owed, 1 client; build green; no canvas, built from the /history pattern. Limit: anyone can attest, so 'clients' counts distinct attester addresses

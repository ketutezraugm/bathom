# ARCHITECTURE: Bathom

Status: draft 2026-11-28. Binding inputs: `docs/plans/DECISIONS-SUMMARY.md`, measured numbers in `docs/research/SPIKES.md`. Product behaviour is in `docs/PRD.md`. Marked `unverified` where not yet measured or confirmed.

## 1. System diagram

```
                      Judge / client / MM operator (browser, no login for read)
                                         |
                                  [ web  (Render web service, Next.js) ]
                                   | public view | operator console | /api/chat
                                   |                 |                   |
              reads (anon key, RLS)|                 | service role      | Anthropic Messages API
                                   v                 v                   v
                          +-------------------------------+      [ Claude API ]
                          |  Supabase Postgres (RLS)      |      claude-opus-5-5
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

Mermaid equivalent of the data paths:

```mermaid
flowchart LR
  W[web Next.js] --> DB[(Supabase)]
  W --> C[Claude API]
  MM[mm-agent worker] --> V[BathomVault 177]
  MM --> DB
  PA[pay-agent worker] --> RPC[public RPC]
  PA --> HSP[HSP MCP QA]
  PA --> EAS[EAS 177]
  PA --> DB
  V --> POOL[HSKSwap pool]
  CLI[bathom-verify] --> RPC
  CLI --> EAS
```

Network split (labelled in the UI): vault, pool, EAS on mainnet 177; HSP settlement on QA testnet (accepted for judging, Q25/Q30).

## 2. Stack

`Version` is filled by another agent.

| Layer | Choice | Version | Why (one line) | Rejected |
|---|---|---|---|---|
| Contracts | Solidity 0.8 + Hardhat 2 | hardhat 2.30.0, toolbox ^5.0.0 (as in spike a), solc 0.8.39 | Spike a passed 8/8 on a mainnet fork; Windows works with npm only | Foundry (not installed, needs extra setup on Windows); Hardhat 3 (untested) |
| Chain client | viem | viem 2.58.8 | Typed ABIs, multicall, `signTypedData`; spike c used it | ethers v6 (heavier typing, no gain) |
| Language | TypeScript, Node 24 | Node 24 (installed; LTS 26.13.1 not needed), typescript 7.0.2, tsx 4.23.15 | One language across agents, web, meter, CLI | Python agents (second toolchain) |
| Monorepo | npm workspaces | npm 12 | No extra tool; spikes already use npm | pnpm/turbo (new tools for 6 packages) |
| Web | Next.js | next 16.4.6, react 19.3.1 | Public pages, API routes and chat in one Render service | Vite SPA + separate API (two deploys) |
| DB | Supabase Postgres + RLS | supabase-js 2.119.2, CLI 3.4.0 | Public-read policies for judges, service role for agents | SQLite on Render disk (no RLS, single instance); Firebase |
| Workers | Render background worker (mm-agent) + VPS with fixed IP (pay-agent, HSP allowlist; D17) | n/a | Two separate processes with separate keys and roles | One process with two modules (loses the two-company story) |
| LLM | Claude `claude-haiku-5-5` at effort `low` (D29), `@anthropic-ai/sdk` | @anthropic-ai/sdk 1.14.0 | Tool use; cheapest option that needs no port | Groq gpt-oss-120b, Gemini 3.8 Flash (both need a port; D29) |
| Validation | zod | zod 4.6.7 | One schema for tool inputs, terms JSON, env | Hand-written checks |
| Attestations | EAS predeploy `0x4200...0021` | eas-sdk 2.10.0 | No contract to write; public, indexed schema | Custom registry contract (more audit surface) |
| HSP client | `@modelcontextprotocol/sdk` | @modelcontextprotocol/sdk 1.32.2 | Spike c built on 1.32.2; REST needs manual onboarding | HSP REST (HMAC/JWT merchant onboarding is slow) |
| Oracle (on chain) | HSKSwap pool TWAP via `observe` | n/a | APRO blocks contract reads (spike a) | APRO on chain (needs whitelist); Supra (fallback only) |
| Oracle (off chain) | APRO BTC/USD EOA read | n/a | Fair-value signal; 0.5%/24 h so only a cross-check | Chainlink Streams (not needed) |
| Tests | vitest (unit), Hardhat fork tests | vitest 5.1.2, @playwright/test 1.65.1 | Fast unit; fork tests reuse spike a | Jest (slower with ESM); Foundry |
| Errors | Sentry free tier | @sentry/nextjs, @sentry/node 11.20.0 | Cheap, workers and web | Self-hosted logging |
| Lint/format | eslint + prettier | eslint 10.16.0, prettier 3.10.1 | Standard | Biome (less familiar) |
| CI | GitHub Actions | n/a | Repo is on GitHub | Render-only checks |

## 3. Repo structure

```
bathom/
  package.json                 # workspaces: packages/*, apps/*
  .env.example
  render.yaml                  # web + mm-agent worker
  deploy/                      # pay-agent VPS: systemd unit + README
  packages/
    meter/                     # pure V3 math, per-block check, hourly aggregate, counterfactual
    contracts/                 # BathomVault.sol, hardhat config, deploy scripts, fork tests, ABIs
    shared/                    # zod schemas (terms, mandate, proposals), constants, chain config
    verify/                    # bathom-verify CLI, run as `npm run verify -- <uid>` from a clone (npm publish optional, HUMAN-CONFIRM)
  apps/
    mm-agent/                  # block loop, policy, vault client
    pay-agent/                 # hourly state machine, HSP client, journal
    web/                       # Next.js: public, console, /api
  supabase/
    migrations/                # SQL files, applied in order
    seed.sql                   # demo data
  evals/
    chat-cases.json            # 25 cases
    run.ts                     # scoring script
  data/
    demo-hour.json             # recorded hour for demo mode
  docs/
```

Rule: `packages/meter` has no I/O. It takes plain data, returns plain data. Agents, web and CLI all import it, so the number on the page, the number paid and the number the CLI recomputes come from one function.

## 4. Contract: BathomVault

Solidity 0.8, Hardhat 2, deployed to mainnet 177, verified on Blockscout. Starts from `spikes/vault-fork/contracts/BathomVault.sol` (feed-based) and replaces the APRO reference with the pool TWAP. Decimals and pool tokens are read from the pool in the constructor (the spike hardcoded 18/6/8). `unverified` until the fork test suite passes.

### 4.1 Storage

| Variable | Type | Notes |
|---|---|---|
| `owner` | address | Cold key; browser wallet |
| `operator` | address | Hot key on mm-agent worker |
| `npm` | INonfungiblePositionManager | HSKSwap NPM `0xDF0A...cad5` (full address from spike config) |
| `pool` | address | WBTC/USDT 0.3% `0xd9EA2cE468957Ba49cCC38C4758Ed6ecD561449A`, immutable |
| `router` | ISwapRouter02 | Used by `swap` (or direct pool swap, decide in M1) |
| `tokenId` | uint256 | Current position, 0 if none |
| `paused` | bool | |
| `hwm` | uint256 | High-water mark of vault value, USDT 6 dec, at reference price |
| `m` | Mandate | See below |

### 4.2 Mandate struct

| Field | Type | Default | Meaning |
|---|---|---|---|
| `maxWidthTicks` | uint16 | 400 | Max `tickUpper - tickLower` (±2%) |
| `maxCenterDevBps` | uint16 | 50 | Band centre vs TWAP reference |
| `twapWindow` | uint32 | 1800 | Seconds for `observe` |
| `maxNotionalUsd` | uint256 | 250e6 | Desired amounts valued at reference |
| `maxSwapUsd` | uint256 | 50e6 | Per `swap` |
| `maxSwapDevBps` | uint16 | 150 | Post-swap pool price vs TWAP reference |
| `swapCooldownBlocks` | uint32 | 30 | Min blocks between swaps (about 60 s) |
| `stopLossBps` | uint16 | 9000 | Trip when value < hwm * this / 10000 |

### 4.3 Functions

| Function | Access | Effect | Reverts |
|---|---|---|---|
| `rebalance(lo, hi, a0, a1, min0, min1, swapZeroForOne, swapIn, swapMinOut)` | operator | Exit current position, optional ratio swap, mint new inside mandate | `NotOperator`, `Paused`, `BadTicks` (lo >= hi or off spacing), `BandTooWide(w, max)`, `CenterOffReference(dev, max)`, `NotionalTooHigh(usd, max)`, `TwapUnavailable` |
| `swap(zeroForOne, amountIn, minOut, reasonHash)` | operator | Swap through the pool inside caps | `NotOperator`, `Paused`, `SwapTooLarge(usd, max)`, `SwapCooldown(blocksLeft)`, `PriceTooFarFromReference(devBps, max)`, `SwapSlippage` |
| `trip()` | anyone | If value at reference < stopLossBps of `hwm`: exit, `paused = true` | `NotTripped(value, threshold)` |
| `pause()` | owner | Exit position, `paused = true` | `NotOwner` |
| `unpause()` | owner | `paused = false`, `hwm` reset to current value | `NotOwner` |
| `setMandate(Mandate)` | owner | Replace mandate; emits old and new | `NotOwner`, `BadMandate` (hard ceilings in code: width <= 1000 ticks, notional <= $1,000) |
| `setOperator(addr)` | owner | Rotate hot key | `NotOwner` |
| `withdraw(token, amount)` | owner | Send tokens to owner; scales `hwm` down by the withdrawn value so a withdrawal never trips the stop-loss | `NotOwner` |
| `value()` | view | Vault value at reference: idle balances + position amounts | none |
| `reference()` | view | TWAP price via `observe([window,0])` | `TwapUnavailable` if cardinality too low |
| `poke()` | anyone | Updates `hwm` upward if value is above | none |

Rules:
1. Reference price = arithmetic-mean tick over `twapWindow` from `observe`; price from `getSqrtRatioAtTick`. Cardinality 240 verified on the pool (SPIKES).
2. Centre check as in spike a: band-mid sqrt price vs reference sqrt price, deviation in bps of price (about 2 times the sqrt deviation).
3. `swap` rule: amount in valued at reference <= `maxSwapUsd`; at most one swap per `swapCooldownBlocks`; after the swap `|p_after - ref| / ref <= maxSwapDevBps`; `minOut` at least the amount at reference less 1% (`SwapSlippage`). No direction rule: the on-chain reference is the pool's own TWAP, which converges to the pool price when the pool has been off APRO for a while, so "toward the reference" would block exactly the arb we want. Direction (toward APRO) is enforced off chain by the agent, and on chain only once APRO whitelists the vault (F13). The caps bound the worst case to $50 per minute and 1.5% from the 30-min price.
4. `rebalance` may include one ratio swap before the mint (`swapIn = 0` skips it). After the price leaves a ±1% band the vault holds one token, and a centred re-mint needs about half of it swapped, which the $50 arb cap can't do. Ratio-swap rules: value at reference <= `maxNotionalUsd / 2`; `swapMinOut` within 1% of reference; post-swap price within `maxSwapDevBps` of TWAP; the ratio leg shares the `swapCooldownBlocks` cooldown with `swap()` (one `lastSwapBlock`; a `swapIn = 0` rebalance is not cooled). The arb `swap()` keeps its $50 cap. Leftovers stay in the vault.
5. `value()` counts everything in the vault and the position, so a pulled position does not read as a loss.
6. `trip()` is permissionless by design: the stop-loss does not depend on the operator being alive. Known limit: someone who pushes the 30-min TWAP down 10% can trip it. That costs them real money on an $89k pool and only pauses us (no funds leave), so it is accepted.

### 4.4 Events

| Event | Fields |
|---|---|
| `Rebalanced(tokenId, lo, hi, a0, a1, reasonHash)` | reasonHash = keccak of the reason string logged in DB |
| `Swapped(zeroForOne, amountIn, amountOut, priceBefore, priceAfter, reasonHash)` | |
| `Tripped(caller, value, hwm)` | |
| `VaultPaused(by)` / `VaultUnpaused(by)` | Named apart from the `Paused` error (D23) |
| `MandateSet(old, new)` | |
| `OperatorSet(old, new)` | |
| `Withdrawn(token, amount)` | |

Gas (spike a, measured): mint 611,495; rebalance 573,368; swap 126,138.

### 4.5 APRO

APRO `latestRoundData` reverts `No access` for contracts (SimpleReadAccessController `0xb22d...46bC`). Plan: agent reads APRO off chain as a signal and logs it. If APRO whitelists the vault, `v2` adds an optional `maxTwapAproDevBps` check (Should, F13). Staleness guard on APRO would need >86,400 s, so it is weak and not relied on.

## 5. EAS schemas

Registered on the predeployed EAS at `0x4200000000000000000000000000000000000021`. Registration cost: gas only, measured in M1 `unverified`.

### 5.1 MeterHour

| Field | Type |
|---|---|
| `termsHash` | bytes32 |
| `fromBlock` | uint64 |
| `toBlock` | uint64 |
| `blocksInBand` | uint32 |
| `blocksTotal` | uint32 |
| `owedUsdMicros` | uint64 |
| `meterVersion` | string (semver of `packages/meter`) |
| `samplesHash` | bytes32 (keccak of the per-block in-band bit string plus block hashes) |

Schema string: `bytes32 termsHash,uint64 fromBlock,uint64 toBlock,uint32 blocksInBand,uint32 blocksTotal,uint64 owedUsdMicros,string meterVersion,bytes32 samplesHash`. Revocable: false. Recipient: vault address. Attester: meter signer (pay-agent key; see section 13 for why the client attests).

### 5.2 PaymentLink

| Field | Type |
|---|---|
| `meterUID` | bytes32 (ref to MeterHour; also set as the EAS `refUID`) |
| `hspPaymentRequestId` | string |
| `hspTxHash` | bytes32 (QA chain tx) |
| `status` | string (`payment-safe`, `payment-failed`, `skipped_zero`, `paused_for_owner`) |

Schema string: `bytes32 meterUID,string hspPaymentRequestId,bytes32 hspTxHash,string status`.

## 6. Payment terms

### 6.1 JSON schema

Served at `https://<web>/.well-known/bathom-terms.json`. Validated by zod in `packages/shared`.

| Field | Type | Example |
|---|---|---|
| `version` | int | 1 |
| `merchant_name` | string, exact | `Bathom` |
| `pool` | address | `0xd9EA...449A` |
| `chain_id` | int | 177 |
| `band_bps` | int | 200 (±2%) |
| `l_min_usd_micros` | uint | 100000000 (depth within band that counts; set at publish to at most 75% of deployed notional, so a $150 position qualifies with headroom) |
| `price_usd_micros_per_hour` | uint | 1000000 (full hour at L_min) |
| `reference` | string | `pool-twap-1800s` |
| `pay_to` | address | MM payee |
| `valid_from` | ISO time | |
| `valid_until` | ISO time | |
| `meter_version` | string | `1.0.0` |
| `signer` | address | MM operator address |
| `signature` | hex | EIP-191 over canonical JSON without `signature` |

### 6.2 Signing and pinning

1. Canonicalise: keys sorted, no whitespace, UTF-8.
2. `termsHash = keccak256(canonical)`.
3. MM operator key signs with `personal_sign` (EIP-191) over `termsHash`.
4. pay-agent fetches, recovers signer, checks `signer == allowlisted MM address` and `termsHash == pinned hash` in the client mandate. A changed hash sets the payment to `paused_for_owner`.
5. `signer` is the operator key, so terms can be rotated only by that key; `pay_to` is separate so funds go to an owner-controlled address.

## 7. Metering

All in `packages/meter`, pure functions, no I/O.

### 7.1 Per-block check

Inputs per block `b`: pool `sqrtPriceX96`, `tick`, `liquidity`; our position `(tickLower, tickUpper, L)`; reference tick (TWAP); terms.

1. `refSqrt = sqrtAtTick(refTick)`. Band bounds: `lo = refSqrt * sqrt(1 - band)`, `hi = refSqrt * sqrt(1 + band)` (V3 math from spike b).
2. Our liquidity inside `[max(tickLower, lo), min(tickUpper, hi)]` gives depth in USD: `amounts(L, a, b)` valued at reference.
3. `inBand(b) = depthUsd >= l_min` AND `tickLower <= tick < tickUpper` (position is active at spot).
4. Missing position (`tokenId = 0`) or `paused`: `inBand = false`.

### 7.2 Hour aggregate

1. `blocksTotal = toBlock - fromBlock + 1` (about 1,800 at 2 s).
2. `blocksInBand = sum inBand(b)`.
3. `owedUsdMicros = floor(price_usd_micros_per_hour * blocksInBand / blocksTotal)`.
4. `samplesHash = keccak(bitstring || blockHashes)`.
5. Output `{blocksInBand, blocksTotal, owedUsdMicros, samplesHash, meterVersion}`.

Example: 1,692 of 1,800 blocks, price 1,000,000 micros: owed 940,000 micros = 0.94 USDC.

### 7.3 Data sources

| Mode | Source | Cost |
|---|---|---|
| Live (mm-agent) | One multicall per block: slot0, position, `observe`, APRO | about 130 ms measured without `observe`; with `observe` `unverified` |
| Replay (pay-agent, CLI) | One `getLogs` for pool Swap + NPM events, chunked to 5,000 blocks, state replayed in memory | Under 60 s per hour (target) |
| Fallback | 1,800 archive `eth_call` | Slow, needs batching |

Replay reconstructs the reference tick from Swap-event ticks plus `observe` snapshots at chunk boundaries; exact equality with the live path is a test (S-METER-1). `unverified` that Swap logs alone give the exact TWAP; if not, replay uses archive `observe` per block.

### 7.4 Counterfactual

`impact(poolState, sizeUsd, direction, withOurLiquidity: boolean)`:

1. Build tick-liquidity map from the pool's initialised ticks (from `tickBitmap`/`ticks` multicall, cached).
2. Without: subtract our `L` over `[tickLower, tickUpper]`.
3. Run V3 swap math (matches QuoterV2 to the raw unit, spike b) for both maps.
4. Return `{impactWithBps, impactWithoutBps, depthWithin1pct, depthWithin2pct, ourShareOfTvlBps}`.

Web calls this in the browser from a cached tick snapshot (target under 300 ms).

## 8. pay-agent state machine

One run per hour per terms hash. Key `hour_start` is unique in `payments`.

| State | Entry condition | Action | Next |
|---|---|---|---|
| `IDLE` | top of hour | Load terms URL | `TERMS_OK` or `TERMS_BAD` |
| `TERMS_BAD` | signature/hash/signer mismatch, or expired | Record `paused_for_owner` with reason | `DONE` |
| `TERMS_OK` | hash pinned | Run meter for hour | `METERED` |
| `METERED` | meter result | Write MeterHour attestation | `ATTESTED` |
| `ATTESTED` | UID stored | If `owed == 0` | `SKIPPED_ZERO` |
| `ATTESTED` | owed > 0 | Check client mandate: per-hour cap, per-day cap, payee allowlist | `MANDATE_OK` or `OVER_CAP` |
| `OVER_CAP` | any rule fails | Record `paused_for_owner`, notify console | `DONE` (resumes on owner approval) |
| `SKIPPED_ZERO` | owed 0 | PaymentLink status `skipped_zero`; no HSP call | `DONE` |
| `MANDATE_OK` | | `create_order` (journal flow_id, payment_request_id) | `ORDERED` |
| `ORDERED` | | `prepare_payment` (retry up to 3 on quote expiry / code 30043) | `PREPARED` |
| `PREPARED` | | Balance check, sign typed data, `finalize_payment` | `FINALIZED` |
| `FINALIZED` | | `submit_payment` | `SUBMITTED` |
| `SUBMITTED` | | Poll `query_payment` every 15 s up to 10 min | see HSP statuses |
| `PAID` | `payment-safe` | Write PaymentLink attestation | `DONE` |
| `FAILED` | `payment-failed` | Record `status_reason`, no auto retry | `DONE` |
| `TIMEOUT` | 10 min without terminal status | Keep `payment-timeout`, schedule resume | `SUBMITTED` on resume |

### 8.1 HSP statuses (from spike c)

| Status | Treatment |
|---|---|
| `payment-submitted`, `payment-verified`, `payment-processing`, `payment-included` | Pending, keep polling |
| `payment-timeout` | Pending, resume later |
| `payment-safe` | Success for Bathom (Payment-safe in the report copy) |
| `payment-failed` | Terminal failure |
| `payment-finalized` | Possible later state; treated as success if reached `unverified` |

Tool names confirmed in spike code: `get_chain_config`, `create_order`, `prepare_payment`, `finalize_payment`, `submit_payment`, `query_payment`. The other two of the 8 are `unverified` (listed in `schemas.json` once allowlisted).

### 8.2 Journal and resume

1. Journal is a Postgres row (`payments`) plus a local `journal.json` for the worker (spike c used the file).
2. Every transition writes `{stage, flow_id, payment_request_id, updated}` before the next call.
3. On start, the worker scans rows not in `DONE`; for `ORDERED` and later, it resumes from the stage and never calls `create_order` again.
4. `query_payment` retention is possibly short (15-40 min, third party, `unverified`): poll right after submit, and store the last status.
5. Idempotency: unique `(terms_hash, hour_start)`; MeterHour attest checks for an existing UID first.

### 8.3 Client mandate

Stored in `client_mandate` and signed (EIP-191) by the client owner wallet; the pay-agent verifies the signature on load.

| Field | Default |
|---|---|
| `max_usd_per_hour` | 2.00 |
| `max_usd_per_day` | 24.00 |
| `payee_allowlist` | MM `pay_to` only |
| `pinned_terms_hash` | set by owner |
| `valid_until` | owner-set |

## 9. Chat

Route `POST /api/chat`. Model `claude-opus-5-5`, tool use, structured output, server-side fallbacks on. Streaming reply.

### 9.1 Tools

| Tool | Kind | Input | Returns |
|---|---|---|---|
| `get_position` | read | none | band ticks, USD split, in-range, fees, IL |
| `get_pnl` | read | `{window: '1h'|'24h'|'all'}` | value change, fees, IL, gas; no APY field exists |
| `get_mandate` | read | none | mandate with headroom used |
| `get_recent_actions` | read | `{limit<=20}` | action rows with reasons |
| `get_hour_report` | read | `{hour_start}` | blocks held, owed, payment status |
| `get_market` | read | none | pool price, reference, APRO, divergence, volatility |
| `propose_change` | propose | `{param: enum, value: number, rationale: string}` | proposal id + diff (not applied) |

`param` enum: `band_width_ticks`, `max_notional_usd`, `recentre_threshold_bps`, `swap_cap_usd`, `arb_threshold_bps`, `pool` (Should: WETH/USDT). No tool has a signer or transfer.

### 9.2 Confirm path

| Kind | Examples | Path |
|---|---|---|
| Strategy param inside mandate | band 300 ticks, swap cap $30 | Server: zod, clamp, diff; UI shows diff; operator confirms (`POST /api/proposals/:id/confirm`, operator session); `strategy_params` row; mm-agent reads it each block |
| Mandate change | width cap 400 to 600, notional cap | Server marks `needs_owner_signature`; UI builds `setMandate` calldata; owner signs in a browser wallet; chain event updates console; chat never signs |
| Outside hard ceilings or injection | width 2,000 | Refuse; proposal not created; reason logged |

Operator confirm auth: a wallet signature (SIWE-style) from the operator console address, checked server-side `unverified` on exact library; judges never see this screen.

## 10. Data model (Supabase)

All times `timestamptz`. Writes only via service role. RLS enabled on every table.

| Table | Columns | Public read |
|---|---|---|
| `block_samples` | `block bigint pk`, `ts`, `pool_tick int`, `ref_tick int`, `aproprice numeric`, `in_band bool`, `depth_usd numeric`, `rolled bool` | No (hourly roll-ups public) |
| `hourly_rollup` | `hour_start pk`, `blocks_total`, `blocks_in_band`, `avg_depth_usd`, `pool_price_open/close` | Yes |
| `actions` | `id`, `ts`, `block`, `kind` (recentre/swap/trip/pause/revert), `reason text`, `reason_hash`, `tx_hash`, `params jsonb`, `status` | Yes |
| `hour_reports` | `hour_start pk`, `terms_hash`, `from_block`, `to_block`, `blocks_in_band`, `blocks_total`, `owed_usd_micros`, `meter_uid`, `meter_version` | Yes |
| `payments` | `id`, `hour_start`, `terms_hash`, `status`, `flow_id`, `payment_request_id`, `hsp_tx_hash`, `link_uid`, `status_reason`, `stage`, `updated`; unique `(terms_hash, hour_start)` | Yes (no flow secrets) |
| `proposals` | `id`, `ts`, `param`, `current`, `proposed`, `clamped bool`, `kind` (strategy/mandate), `status` (pending/confirmed/rejected/expired), `chat_msg_id` | No (operator) |
| `strategy_params` | `id`, `ts`, `band_width_ticks`, `max_notional_usd`, `recentre_threshold_bps`, `swap_cap_usd`, `arb_threshold_bps`, `source_proposal` | No |
| `client_mandate` | `id`, `owner`, `max_usd_per_hour`, `max_usd_per_day`, `payee_allowlist jsonb`, `pinned_terms_hash`, `owner_sig`, `valid_until` | Yes (shows caps) |
| `heartbeats` | `agent text pk`, `ts`, `block`, `status`, `version` | Yes |
| `chat_log` | `id`, `ts`, `session`, `role`, `content`, `tool_calls jsonb`, `tokens_in`, `tokens_out`, `latency_ms` | No |
| `terms_history` | `terms_hash pk`, `json`, `signature`, `first_seen` | Yes |

### 10.1 RLS policies

| Policy | Rule |
|---|---|
| `public_read_<table>` | `for select using (true)` on `hourly_rollup`, `actions`, `hour_reports`, `payments`, `client_mandate`, `heartbeats`, `terms_history` |
| `no_anon_write` | No insert/update/delete policy for anon or authenticated; service role bypasses RLS |
| `operator_read` | Operator console reads `proposals`, `strategy_params`, `chat_log`, `block_samples` through server routes with service role, not direct from the browser |
| Column hygiene | `payments` view `payments_public` omits `flow_id` and `payment_request_id` if sensitive; table itself not exposed |

Retention: `block_samples` older than 48 h rolled into `hourly_rollup` and deleted nightly.

## 11. API routes (Next.js)

| Route | Method | Auth | Purpose |
|---|---|---|---|
| `/api/snapshot` | GET | public, cached 5 s | Pool state, depth, reference, position, latest report |
| `/api/ticks` | GET | public, cached 30 s | Tick-liquidity map for the slider |
| `/api/feed` | GET | public | Last N actions |
| `/api/reports` | GET | public | Hour reports with payment status |
| `/api/terms` | GET | public | Serves terms JSON (same as `/.well-known/bathom-terms.json`) |
| `/api/health` and `/health` | GET | public | Commit, DB ok, last block, heartbeat ages |
| `/api/chat` | POST | operator session, rate limited | Claude with tools |
| `/api/proposals/:id/confirm` | POST | operator session | Apply strategy param |
| `/api/proposals/:id/reject` | POST | operator session | Reject |
| `/api/client/approve` | POST | owner signature | One-time cap raise for a held hour |
| `/api/demo/hour` | GET | public | Recorded hour (demo mode) |

Pages: `/` public view, `/console` operator console, `/client` client report view, `/verify` shows the CLI command per report.

## 12. Environments

| Env | Chain | Purpose | Notes |
|---|---|---|---|
| Local fork | Hardhat fork of 177 (set `chains: {177: {hardforkHistory: {cancun: 0}}}`) | Contract and agent tests | `FORK_BLOCK` pinned for repeatable tests |
| Mainnet | 177 | Live vault, EAS, metering | Real $100-200 |
| HSP QA | HSP MCP `mcp-qa.hashkeymerchant.com` + QA testnet | Payments | IP allowlisted; 403 until then |
| Supabase | One project; local migrations via CLI | Data | Branch DB for migration tests optional |
| Render | Production only; preview env optional | web + workers | |

## 13. Keys and secrets

| Key | Holder | Powers | Storage |
|---|---|---|---|
| Owner | MM operator human | `pause`, `unpause`, `setMandate`, `setOperator`, `withdraw` | Browser wallet; never on server |
| MM operator | mm-agent worker | `rebalance`, `swap`; signs terms | Render env secret |
| Payer EOA | pay-agent worker | Signs HSP payments (QA testnet); attests EAS (mainnet 177, needs HSK for gas) | Render env secret, small QA USDC + mainnet HSK balance |
| Client owner | Client human (same person in demo) | Signs client mandate and cap raises | Browser wallet |
| Supabase service role | web server routes + workers | Writes | Render env secret |
| Supabase anon | browser | Reads public tables | Public |
| Anthropic key | web | Chat | Render env secret, spend cap |
| Sentry DSN | all | Errors | Env |

Rules:
1. `.env.example` lists names and comments, no values. `.env` in `.gitignore` (already added).
2. Render env groups: `shared-public`, `mm-secrets`, `web-secrets`; the payer key lives only in `/etc/bathom/pay-agent.env` (mode 600) on the VPS.
3. Operator and payer keys are different addresses on different hosts (Render vs the pay-agent VPS).
4. Operator hot key holds only gas HSK (small). Vault funds are inside the vault.
5. No key in logs; the worker redacts addresses of keys by using public addresses only.
6. Key rotation: owner calls `setOperator`; terms re-signed and the client re-pins the new hash.

The attester for MeterHour: pay-agent key (client side), so the metering belongs to the payer, not the MM. Any address can attest on an open schema: verified on a fork at block 30793800 (T17; attest gas about 424k MeterHour, 397k PaymentLink).

## 14. CI

GitHub Actions on every push and PR.

| Step | Command | Gate |
|---|---|---|
| Lint | `npm run lint` | Blocks merge |
| Typecheck | `npm run typecheck` (`tsc -b`) | Blocks merge |
| Unit | `npm run test:unit` (meter, shared, policy, mandate checks) | Blocks merge |
| Fork tests | `npm run test:fork` (Hardhat on a pinned mainnet block) | Blocks merge; needs `RPC_URL` secret; cached |
| Eval | `npm run eval` (25 chat cases, needs Anthropic key) | Not blocking on PR; run nightly and before freeze; pass bar 22/25 |
| Migration check | Apply `supabase/migrations/*` to a fresh local DB | Blocks merge |
| Build | `next build`, worker builds | Blocks merge |

## 15. Deploy and rollback

Render Blueprint (`render.yaml`):

| Service | Type | Plan | Health |
|---|---|---|---|
| `bathom-web` | web | paid, no sleep | `/health` |
| `bathom-mm-agent` | worker | paid | Heartbeat row age under 30 s |
| `bathom-pay-agent` | worker | paid | Heartbeat row age under 10 min |

Steps:
1. Contracts: `npm run deploy:vault -w packages/contracts` (mainnet), verify on Blockscout, record address in `packages/shared/chains.ts` and Render env.
2. Register EAS schemas once; record schema UIDs in env.
3. Apply Supabase migrations from the repo (`supabase db push`).
4. Push to `main`; Render auto-deploys; confirm `/health`.
5. Rollback: Render dashboard "Rollback" to previous deploy; flags can disable `MM_ENABLED`, `HSP_LIVE`, `CHAT_ENABLED`, `ARB_ENABLED` without a deploy; contract rollback is `pause()` plus `withdraw`, not a redeploy.
6. Vault upgrades deploy a new vault; funds move by owner `withdraw` and deposit. No proxy.

Migrations are forward-only SQL files in `supabase/migrations/` named `NNNN_name.sql`; no edits to applied files.

## 16. Seed and demo data

| Item | Content | Use |
|---|---|---|
| `supabase/seed.sql` | 48 hours of `hourly_rollup`, 20 `actions`, 24 `hour_reports`, 24 `payments`, `client_mandate`, `terms_history` | Local dev, screenshots, empty-state testing |
| `data/demo-hour.json` | One recorded real hour: pool states per block (or Swap logs), our position, reference ticks, expected meter output | Demo mode and meter regression test |
| Demo mode | `?demo=1` or `DEMO_MODE_DEFAULT=1`: pages read the recorded hour; slider uses the recorded tick map; label `Replay of recorded hour, not live` | Backup for pitch and judging |
| Zero-pay fixture | Recorded hour with `paused` at minute 2 | F7 demo and test |
| Revert fixture | Tx hash and revert name for `BandTooWide` | F4 |

Seed data is marked `source = 'seed'` in every row and hidden from the live pages unless demo mode is on.

## 17. Open items and `unverified` list

| Item | Owner | When |
|---|---|---|
| Version column in stack table | other agent | before M1 |
| HSP IP allowlist, any-EOA payer, min/max amount, the other 2 of 8 tools | request to HSP | now |
| `observe` cost inside the block multicall | M1 measurement | 11-29 |
| Replay TWAP exactness from Swap logs | M1 test | 11-29 |
| EAS open-attester behaviour and schema registration gas | M1 | 11-29 |
| APRO whitelist for the vault | request to HSK/APRO | now; not blocking |
| Swap via SwapRouter02 vs direct pool swap in the vault | M1 decision by gas and revert behaviour | 11-29 |
| Operator console auth method | M1 | 11-30 |

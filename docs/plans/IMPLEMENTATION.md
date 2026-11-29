# Bathom Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans. Steps use checkbox syntax. Sonnet subagents implement in parallel git worktrees; the Opus lead reviews and merges.

**Goal:** Ship Bathom (mandate vault + mm-agent + meter + pay-agent/HSP + public page) live on HashKey mainnet 177 by the 2026-12-03 11:00 WIB deadline.

**Architecture:** npm-workspaces TypeScript monorepo. `packages/meter` is pure (no I/O) and is the single source of the number shown, paid and re-verified. `BathomVault` enforces the mandate on chain; mm-agent (Render worker) and pay-agent (VPS with a fixed IP for the HSP allowlist) hold separate keys; Next.js serves the public view, console and chat; Supabase holds feed and report data; EAS holds attestations.

**Tech Stack:** Solidity 0.8.39 + Hardhat 2.30.0 (toolbox ^5.0.0), Node 24, TypeScript 7.0.2, viem 2.58.8, zod 4.6.7, Next.js 16.4.6 / React 19.3.1, supabase-js 2.119.2, eas-sdk 2.10.0, @modelcontextprotocol/sdk 1.32.2, @anthropic-ai/sdk 1.14.0, vitest 5.1.2, @playwright/test 1.65.1.

**Spec:** `docs/PRD.md`, `docs/ARCHITECTURE.md`, `docs/plans/DECISIONS-SUMMARY.md`, `docs/research/SPIKES.md`. No scope beyond these.

## Global Constraints

1. Chain 177. Pool WBTC/USDT 0.3% `0xd9EA2cE468957Ba49cCC38C4758Ed6ecD561449A`. EAS `0x4200000000000000000000000000000000000021`. NPM `0xDF0A9b833Db0E4CeEa103A4408f3B68e7FC0cad5`. Block time 2 s.
2. Mandate defaults: width 400 ticks, centre 50 bps, TWAP 1800 s, notional 250e6, swap 50e6, swap dev 150 bps, cooldown 30 blocks, stop-loss 9000 bps. Hard ceilings in code: width 1000, notional 1000e6.
3. Named reverts exactly: `NotOwner NotOperator Paused BadTicks BandTooWide CenterOffReference NotionalTooHigh TwapUnavailable SwapTooLarge SwapCooldown PriceTooFarFromReference SwapSlippage NotTripped BadMandate`.
4. No profit or APY claim in code or copy (no APY field exists). Labels verbatim: `Replay of recorded hour, not live`; HSP lines labelled QA testnet.
5. No chat tool has a signer; model is `claude-opus-5-5`. Flags: `DEMO_MODE_DEFAULT CHAT_ENABLED HSP_LIVE ARB_ENABLED MM_ENABLED`.
6. Unit tests run with root vitest: `npx vitest run <path>` (works before an app's `package.json` exists). Fork tests: `npm test -w packages/contracts`, pinned `FORK_BLOCK`.
7. Worktrees: branch `task/<ID>`. A task edits only the files it owns. A stub created by an earlier task is overwritten only by the task named as its owner. The lead regenerates `package-lock.json` after each merge. Commit messages carry no AI attribution.
8. Keys: the owner key is never on a server or in a script (browser wallet only). Operator and payer keys come from env and are different addresses.
9. Spike code is ported, not rewritten: `spikes/vault-fork`, `spikes/depth-meter/v3math.ts`, `spikes/hsp-mcp`, `spikes/pool-map`.

## Review Focus

Each line has its pinning test in the named task.

1. Public RPC drops a chunk mid-hour: replay fails (`IncompleteReplay`), never counts a missing block as in band, and no attestation is written (T12, T19).
2. Terms tampered, expired, wrong signer or hash changed: `TERMS_BAD`, payment `paused_for_owner`, no order (T16, T19).
3. Worker restarts mid-rebalance or mid-hour: no second tx, no second attestation, no second `create_order` (T15, T17, T24).
4. Impact slider at extremes ($10, $2,000, size above in-band depth, swap crossing initialised ticks): finite number, with-impact never above without-impact (T10, T21).
5. Position missing, paused, or tick outside the band for part of the hour: those blocks are not in band (T09).

## Schedule view

- Wave = earliest start. Same-wave tasks have no mutual dependency and disjoint files, so they run in parallel. The lead keeps at most 4 worktrees open and picks critical-path tasks first (bold ID).
- Milestones: **M1** demo slice by 11-30 12:00 WIB. **M2a** core flows by the 11-30 20:00 WIB freeze, with ops live by 12-01 12:00 so the 24 h unattended run counts. **M2b** remaining Must features by the 12-02 12:00 WIB freeze. `HUMAN-CONFIRM` tasks are run by the lead only after the owner says yes.

## Task table

| ID | Title | M | Depends | Wave | Files owned | h |
|---|---|---|---|---|---|---|
| **T01** | Root scaffold + shared skeleton | M1 | none | 0 | `package.json`, `tsconfig.base.json`, `vitest.config.ts`, `eslint.config.js`, `.env.example`, `packages/shared/src/{index,chains}.ts`, `packages/shared/src/schemas/*`, stubs `shared/src/{chain/index,eas,terms,flags}.ts` | 1.5 |
| **T02** | Vault port + TWAP reference + rebalance mandate | M1 | none | 0 | `packages/contracts/{package.json,hardhat.config.js,contracts/**,test/helpers.js,test/mandate.test.js}` | 3 |
| **T03** | Vault `swap`: cooldown, dev cap, slippage | M1 | T02 | 1 | `contracts/BathomVault.sol` (edit), `test/swap.test.js` | 3 |
| **T04** | Vault trip, pause, withdraw-hwm, access, ABI export | M1 | T03 | 2 | `BathomVault.sol` (edit), `test/safety.test.js`, `scripts/export-abi.js`, `packages/shared/src/abi/BathomVault.json` | 3 |
| **T05** | Deploy, verify, inspect, first-mint scripts | M1 | T04 | 3 | `scripts/{deploy,verify,inspect,first-mint}.js`, `hardhat.config.js` (edit), `packages/shared/src/deployed.json` | 1.5 |
| T06 | HUMAN-CONFIRM deploy vault + Blockscout verify | M1 | T05 | 4 | writes `deployed.json` | 0.5 |
| T07 | HUMAN-CONFIRM fund vault ($100-200) | M1 | T06 | 5 | none | 0.5 |
| T07b | HUMAN-CONFIRM first mint | M1 | T07 | 6 | none | 0.5 |
| **T08** | Meter package + V3 math port | M1 | T01 | 1 | `packages/meter/{package.json,src/{v3math,types,index,inband,aggregate,impact}.ts,test/v3math.test.ts,test/fixtures/quoter.json}` (inband, aggregate, impact are stubs) | 2 |
| **T09** | Meter in-band check + hour aggregate | M1 | T08 | 2 | `meter/src/{inband,aggregate}.ts`, `meter/test/{inband,aggregate}.test.ts` | 3 |
| T10 | Meter counterfactual impact | M1 | T08 | 2 | `meter/src/impact.ts`, `meter/test/impact.test.ts` | 2.5 |
| T11 | Chain readers (client, snapshot, ticks, ABIs) | M1 | T01 | 1 | `shared/src/chain/{client,snapshot,ticks,index}.ts`, `shared/src/abi/{pool,npm,apro,multicall}.ts`, `shared/test/chain.int.test.ts` | 2.5 |
| **T12** | Hour replay from logs | M1 | T09, T11 | 3 | `shared/src/chain/replay.ts`, `shared/test/replay.int.test.ts` | 3 |
| T13 | Supabase schema, RLS, seed | M1 | none | 0 | `supabase/migrations/{0001_schema,0002_rls}.sql`, `supabase/seed.sql`, `supabase/tests/rls.sql` | 2.5 |
| T14 | mm-agent policy (pure) | M1 | T01 | 1 | `apps/mm-agent/src/policy.ts`, `apps/mm-agent/test/policy.test.ts` | 2.5 |
| **T15** | mm-agent loop + vault client + heartbeat | M1 | T04, T11, T13, T14 | 3 | `apps/mm-agent/{package.json,tsconfig.json,src/{index,loop,vault,db,config}.ts,src/steps/{index,params,arb}.ts}` (params, arb are stubs), `test/loop.test.ts` | 3 |
| T16 | Signed terms (sign, verify, publish) | M1 | T01 | 1 | `shared/src/terms.ts`, `shared/test/terms.test.ts`, `scripts/publish-terms.ts` | 2 |
| T17 | EAS lib (register, attest, read) | M1 | T11 | 2 | `shared/src/eas.ts`, `shared/test/eas.fork.test.ts`, `scripts/register-eas-schemas.ts` | 2.5 |
| T18 | HUMAN-CONFIRM register EAS schemas | M1 | T17 | 3 | writes `shared/src/eas-schemas.json` | 0.5 |
| **T19** | pay-agent runner + terms/meter/attest stages | M1 | T12, T13, T16, T17 | 4 | `apps/pay-agent/{package.json,tsconfig.json,src/{index,hourly,db,config}.ts,src/stages/{terms,meter,attest}.ts,src/stages/{zero,mandate,hsp,paylink}.ts}` (last four are stubs), `test/hourly.test.ts` | 3 |
| T20 | Web scaffold + public API routes | M1 | T01, T11, T13 | 2 | `apps/web/{package.json,next.config.ts,tsconfig.json,app/layout.tsx,app/api/{snapshot,ticks,feed,reports,terms}/route.ts,lib/{supabase,chain,cache}.ts,components/Footer.tsx}` | 3 |
| T21 | Public page: hero, slider, feed, reports | M1 | T20, T10 | 3 | `apps/web/{app/page.tsx,components/public/**,lib/impact-client.ts,lib/data.ts}`, `apps/web/test/slider.test.ts` | 3 |
| **T22** | M1 smoke gate (agents live, page, attestation) | M1 | T07b, T15, T18, T19, T21, T50 | 7 | `scripts/smoke-m1.ts` | 1 |
| T23 | HSP client port + 8-tool mock server | M2a | T01 | 1 | `apps/pay-agent/src/hsp/{client,flow,types}.ts`, `apps/pay-agent/test/hsp-mock/server.ts`, `test/hsp.test.ts` | 3 |
| T24 | Journal + resume (money) | M2a | T23 | 2 | `apps/pay-agent/src/journal.ts`, `test/journal.test.ts` | 3 |
| T25 | Client mandate check + signature | M2a | T01 | 1 | `apps/pay-agent/src/mandate.ts`, `test/mandate.test.ts` | 2 |
| T26 | pay-agent zero, mandate, HSP, PaymentLink stages | M2a | T19, T23, T24, T25 | 5 | `apps/pay-agent/src/stages/{zero,mandate,hsp,paylink}.ts`, `test/stages.test.ts` | 3 |
| T27 | Chat lib: tools, propose, clamp, prompt | M2a | T01, T13 | 1 | `apps/web/lib/chat/{tools,propose,clamp,prompt}.ts`, `apps/web/test/propose.test.ts` | 3 |
| T28 | Operator auth (signed nonce) | M2a | T20 | 3 | `apps/web/lib/auth.ts`, `apps/web/app/api/auth/**`, `test/auth.test.ts` | 1.5 |
| T29 | `/api/chat` + proposals confirm/reject | M2a | T27, T28 | 4 | `apps/web/app/api/{chat,proposals}/**`, `lib/chat/{runner,ratelimit}.ts`, `test/chat-route.test.ts` | 3 |
| T30 | mm-agent reads strategy params | M2a | T15 | 4 | `apps/mm-agent/src/steps/params.ts`, `test/params.test.ts` | 1.5 |
| T31 | Console chat UI + diff + owner-sign path | M2a | T27, T28 | 4 | `apps/web/{app/console/{page,layout}.tsx,components/console/chat/**,lib/setMandateCall.ts}`, `test/diff.test.ts` | 3 |
| T32 | Eval set (25 cases) + scorer | M2a | T27 | 2 | `evals/{chat-cases.json,run.ts}` | 3 |
| T33 | `bathom-verify` CLI | M2a | T09, T11, T12, T17 | 4 | `packages/verify/**` | 3 |
| T44 | `render.yaml` + CI workflow + pay-agent VPS deploy files | M2a | T01 | 1 | `render.yaml`, `.github/workflows/ci.yml`, `apps/pay-agent/Dockerfile`, `deploy/**` | 2.5 |
| T45 | Sentry, health, footer heartbeats, flags, gas alert | M2a | T15, T19, T20 | 5 | `apps/web/app/api/health/**`, `apps/web/app/health/**`, `apps/web/{sentry.*.ts,instrumentation.ts,components/Footer.tsx}`, `shared/src/flags.ts`, `scripts/gas-check.ts` | 3 |
| T46 | HUMAN-CONFIRM provision Render (web + mm-agent), Supabase Free, pay-agent VPS | M2a | T44, T13 | 2 | none | 1.5 |
| T47 | Deploy, health, rollback drill, uptime ping | M2a | T45, T46 | 6 | none | 1.5 |
| T34 | Arb step + APRO off-chain read | M2b | T14, T15, T03 | 4 | `apps/mm-agent/src/{apro.ts,steps/arb.ts}`, `test/arb.test.ts` | 2.5 |
| T35 | Console vault page + owner buttons | M2b | T20, T04 | 3 | `apps/web/{app/console/vault/**,components/console/vault/**}` | 3 |
| T36 | Revert-demo + record-action scripts | M2b | T05 | 4 | `packages/contracts/scripts/revert-demo.js`, `scripts/record-action.ts` | 1 |
| T37 | HUMAN-CONFIRM deliberate reverted mainnet tx | M2b | T36, T07b | 7 | none | 0.5 |
| T38 | HUMAN-CONFIRM pause one full hour, then unpause | M2b | T35, T07b, T26 | 7 | none | 0.5 |
| T39 | HUMAN-CONFIRM enable `ARB_ENABLED` live | M2b | T34, T22 | 8 | none | 0.5 |
| T40 | Record demo hour + zero-pay fixture + regression | M2b | T12, T19, T22 | 8 | `scripts/record-demo.ts`, `data/demo-hour*.json`, `meter/test/demo-hour.test.ts` | 2.5 |
| T41 | Demo mode in web | M2b | T40, T21 | 9 | `apps/web/{lib/demo.ts,app/api/demo/hour/route.ts}`, `lib/data.ts` (edit), `test/demo.test.ts` | 2 |
| T42 | Client console + over-cap approve (F9) | M2b | T26, T28 | 6 | `apps/web/{app/client/**,app/api/client/approve/**}`, `test/approve.test.ts` | 2.5 |
| T43 | Playwright e2e, public happy path | M2b | T21, T41 | 10 | `apps/web/{e2e/**,playwright.config.ts}` | 2 |
| T48 | Post-deploy e2e + scheduled prod smoke | M2b | T43, T47 | 11 | `.github/workflows/smoke.yml` | 1.5 |
| T49 | README | M2b | T22, T33 | 5 | `README.md` | 1.5 |
| T51 | Outside-client quickstart (L2): an external person runs pay-agent with their own key against our terms for one hour | M2b | T26, T44 | 6 | `docs/CLIENT-QUICKSTART.md`, `scripts/client-quickstart.ts` | 2 |
| T52 | 24-48 h run history page (L3, was S1) | M2b | T21, T47 | 8 | `apps/web/app/history/**` | 2.5 |
| T53 | HUMAN-CONFIRM HSP live gate (L1): 3+ real metered payments incl. one partial and one zero | M2b | T26, T46 | 7 | none | 1 |

## M1: demo slice

### T01 Root scaffold + shared skeleton
- [ ] 1. Create root `package.json` (workspaces `packages/*`, `apps/*`; scripts `lint typecheck test:unit test:fork eval deploy:vault`), tsconfig base, eslint, prettier, root vitest config including `packages/*/test/**` and `apps/*/test/**`, `.env.example` (names only, grouped per ARCHITECTURE 13).
- [ ] 2. Install every shared dependency once at the root (versions in Tech Stack) so later tasks edit no dependency list except their own new `package.json`. Add `.npmrc` with `save-exact=true` (exact pins), MIT `LICENSE`, and a `setup` script (copies `.env.example` to `.env` if missing, runs Supabase seed when configured).
- [ ] 3. `packages/shared`: `chains.ts` (constants from Global Constraints), `schemas/terms.ts` (fields per ARCHITECTURE 6.1), `schemas/mandate.ts`, `schemas/proposal.ts` (`param` enum: `band_width_ticks max_notional_usd recentre_threshold_bps swap_cap_usd arb_threshold_bps pool`), `schemas/env.ts`. `index.ts` re-exports `./chain`, `./eas`, `./terms`, `./flags`; each stub is `export {}`.
- [ ] 4. Test `shared/test/schemas.test.ts`: the example terms parses; an extra field is rejected.
- Produces: `TermsSchema`, `MandateSchema`, `StrategyParamsSchema`, `ProposalInput`.

Done: `npm run typecheck && npx vitest run packages/shared` exits 0; `npm install && npm run setup` succeeds on a fresh clone.

### T02 Vault port + TWAP reference + rebalance mandate
- [ ] 1. Copy `spikes/vault-fork` (contracts, lib, test, hardhat config) into `packages/contracts`. Move `test/vault.js` fixtures to `test/helpers.js`. Set `chains: {177: {hardforkHistory: {cancun: 0}}}` and `FORK_BLOCK` from env. The 8 spike tests must pass before any edit.
- [ ] 2. Failing `test/mandate.test.js`: 401 ticks reverts `BandTooWide(401,400)`, 400 passes; centre 51 bps reverts `CenterOffReference`, 50 passes; $251 reverts `NotionalTooHigh`; window above cardinality reverts `TwapUnavailable`.
- [ ] 3. Implement: delete the APRO feed and staleness code; `function reference() public view returns (uint160 sqrtX96, int24 tick)` from `observe([window,0])` mean tick (round toward negative infinity); constructor reads tokens and decimals from the pool; Mandate struct per ARCHITECTURE 4.2; `function value() public view returns (uint256 usd6)`; `function rebalance(int24 lo, int24 hi, uint256 a0, uint256 a1, uint256 min0, uint256 min1) external onlyOperator`; `Rebalanced` event with `reasonHash`.
- [ ] 4. Keep the spike's centre-check formula (band-mid sqrt vs reference sqrt, bps of price).

Done: `npm test -w packages/contracts` shows all mandate tests and the 8 ported spike cases passing.

### T03 Vault swap
- [ ] 1. Failing `test/swap.test.js`: $51 `SwapTooLarge`; second swap inside 30 blocks `SwapCooldown`; swap ending 151 bps from reference `PriceTooFarFromReference`; `minOut` below reference less 1% `SwapSlippage`; valid $50 swap emits `Swapped` and prints gas (spike: 126,138).
- [ ] 2. `function swap(bool zeroForOne, uint256 amountIn, uint256 minOut, bytes32 reasonHash) external onlyOperator`. Default route SwapRouter02 `exactInputSingle` (router address from the spike test). If gas or revert behaviour is clearly worse than a direct pool swap with callback, switch and leave a one-line decision comment. No direction rule on chain (ARCHITECTURE 4.3 rule 3).

- [ ] Also: the ratio-swap leg inside `rebalance` (ARCHITECTURE 4.3 rule 4, PRD S-VAULT-4b), sharing the slippage/deviation checks with `swap()`; fork test: price leaves the band, vault holds one token, a single `rebalance` with a ratio leg recentres.

Done: `npm test -w packages/contracts -- --grep swap` all pass.

### T04 Vault trip, pause, withdraw, access, ABI (full TDD)
- [ ] 1. Failing `test/safety.test.js`: value at 91% of hwm, `trip()` reverts `NotTripped`; at 89%, a random address pulls liquidity and the vault is paused (simulate loss with `hardhat_setStorageAt` or an impersonated transfer of vault tokens); withdraw 50% then `trip()` reverts `NotTripped`; non-owner `pause()` reverts `NotOwner`, owner call leaves `tokenId == 0`; operator calling `withdraw pause unpause setMandate setOperator` reverts; `setMandate` above hard ceilings reverts `BadMandate`; `unpause` resets hwm; `poke` raises hwm only.
- [ ] 2. Implement `trip()`, `pause()`, `unpause()`, `setMandate(Mandate)`, `setOperator(address)`, `withdraw(address token, uint256 amount)` (scales hwm by the value removed), `poke()`, events per ARCHITECTURE 4.4.
- [ ] 3. `scripts/export-abi.js` writes `packages/shared/src/abi/BathomVault.json`.

Done: `npm test -w packages/contracts` shows S-VAULT-1..7 and 5b green, and `node packages/contracts/scripts/export-abi.js` writes the ABI.

### T05 Deploy, verify, inspect, first-mint scripts
- [ ] 1. `scripts/deploy.js`: env `OWNER_ADDRESS`, `OPERATOR_ADDRESS`; default mandate; prints the address and writes `packages/shared/src/deployed.json` (`{vault, block}`). The deployer signs with the operator key from env; the owner is only an address argument.
- [ ] 2. `scripts/verify.js` via hardhat-verify with a Blockscout custom chain in `hardhat.config.js` (explorer API URL from env).
- [ ] 3. `scripts/inspect.js` prints owner, operator, mandate, paused, tokenId, value, hwm. `scripts/first-mint.js [--dry]` sends an operator `rebalance` for a +-1% band around `reference()` from the vault's token balances.
- [ ] 4. Dry-run everything on the fork.

Done: `npx hardhat run scripts/deploy.js --network hardhat` then `first-mint.js --dry` prints a `Rebalanced` event and `inspect.js` shows `tokenId != 0`.

### T06 HUMAN-CONFIRM: deploy vault and verify
- [ ] 1. Lead asks the owner to confirm owner address (browser wallet), operator address and mainnet gas spend.
- [ ] 2. Run `deploy.js --network hashkey`, then `verify.js`. Commit `deployed.json`.

Done: Blockscout shows the contract verified; `node packages/contracts/scripts/inspect.js` prints the owner address the owner gave.

### T07 HUMAN-CONFIRM: fund vault
- [ ] 1. Owner transfers $100-200 of WBTC and USDT (roughly even by value) to the vault from the browser wallet. No script touches the owner key.

Done: `inspect.js` shows `value` between $100 and $250 (6-dec units).

### T07b HUMAN-CONFIRM: first mint
- [ ] 1. Owner confirms. Lead runs `first-mint.js` with the operator key from env.

Done: `inspect.js` shows `tokenId != 0` and band width at most 400 ticks; Blockscout shows the `Rebalanced` tx.

### T08 Meter package + V3 math port
- [ ] 1. Create `packages/meter`; copy `spikes/depth-meter/v3math.ts` to `src/v3math.ts` (exports unchanged); add `src/types.ts` (`BlockSample`, `Position`, `MeterTerms`, `HourResult`, re-export `PoolState`, `TickInfo`). `index.ts` exports `v3math types inband aggregate impact`; the last three are stubs `export {}`.
- [ ] 2. Capture 5 QuoterV2 results at a pinned block into `test/fixtures/quoter.json` (one-off script, same method as `spikes/depth-meter/spike.ts`).
- [ ] 3. Test `v3math.test.ts`: `simulateSwap` equals each fixture to the raw unit.

Done: `npx vitest run packages/meter/test/v3math.test.ts` green.

### T09 Meter in-band check + hour aggregate (full TDD)
- [ ] 1. Failing tests. `inband.test.ts` table: in band; depth below `l_min`; tick outside `[tickLower, tickUpper)`; `tokenId = 0`; paused. `aggregate.test.ts`: 1,692 of 1,800 at price 1,000,000 gives owed 940,000; 0 in band gives 0; same input twice gives identical `samplesHash`; one flipped block changes it.
- [ ] 2. `inBand(s: BlockSample, t: MeterTerms): { inBand: boolean; depthUsdMicros: bigint }` and `hourAggregate(samples: BlockSample[], t: MeterTerms): HourResult` per ARCHITECTURE 7.1-7.2; `samplesHash = keccak256(bitstring || blockHashes)`; `meterVersion = '1.0.0'`.

Done: `npx vitest run packages/meter/test/inband.test.ts packages/meter/test/aggregate.test.ts` green.

### T10 Meter counterfactual impact (full TDD)
- [ ] 1. Failing `impact.test.ts`: 20 seeded random sizes ($10-$2,000, both directions) give `impactWithBps <= impactWithoutBps`; the without-our-liquidity result equals the quoter fixture within 1 raw unit; size above in-band depth gives a finite number; size 0 gives 0.
- [ ] 2. `counterfactual(s: PoolState, ticks: TickInfo[], ourPos: Position | null, sizeUsd: number, zeroForOne: boolean): { impactWithBps; impactWithoutBps; depthWithin1pct; depthWithin2pct; ourShareOfTvlBps }`. Without = subtract our `L` over our range, then `simulateSwap` on both maps.

Done: `npx vitest run packages/meter/test/impact.test.ts` green.

### T11 Chain readers
- [ ] 1. `client.ts`: `getClient(): PublicClient` (primary RPC + second RPC fallback, exponential backoff, request-count log). ABIs for pool, NPM, APRO, multicall3.
- [ ] 2. `snapshot.ts`: `readSnapshot(block?: bigint): Promise<Snapshot>` in one multicall: slot0, liquidity, `observe([1800,0])`, vault `tokenId` and `paused`, NPM `positions`, APRO `latestRoundData` read as an EOA (null on failure). `ticks.ts`: `readTickMap(pool, block?): Promise<TickInfo[]>` via `tickBitmap` + `ticks` (port `spikes/pool-map/scan.mts`).
- [ ] 3. Integration test (skipped without `RPC_URL`) asserts shape and prints multicall latency with and without `observe`. If above 400 ms, export `OBSERVE_EVERY_N = 5`, else 1.

Done: `RPC_URL=... npx vitest run packages/shared/test/chain.int.test.ts` prints latency and passes.

### T12 Hour replay from logs
- [ ] 1. Failing `replay.int.test.ts`: 10 sampled blocks equal the archive snapshot path field by field (S-METER-1); a forced chunk failure throws `IncompleteReplay`; 1,800 blocks replay under 60 s (print the time).
- [ ] 2. `replayHour(fromBlock: bigint, toBlock: bigint, opts?): Promise<BlockSample[]>`: one `getLogs` for pool Swap and NPM events chunked to 5,000 blocks, state replayed in memory. If the reference tick from Swap-event ticks plus chunk-boundary `observe` is not exact, fall back to batched archive `observe` per block; record which path was used in a code comment.

Done: `RPC_URL=... npx vitest run packages/shared/test/replay.int.test.ts` passes.

### T13 Supabase schema, RLS, seed
- [ ] 1. `0001_schema.sql`: the 11 tables of ARCHITECTURE 10, each with `source text default 'live'`; unique `(terms_hash, hour_start)` on `payments`; `payments_public` view omits `flow_id` and `payment_request_id`.
- [ ] 2. `0002_rls.sql`: RLS on every table; public select policy on `hourly_rollup actions hour_reports client_mandate heartbeats terms_history` and the view; no write policies.
- [ ] 3. `seed.sql` per ARCHITECTURE 16 (all rows `source='seed'`). `supabase/tests/rls.sql` asserts anon insert fails and anon select on `proposals` returns 0 rows.

Done: `supabase db reset && psql "$LOCAL_DB_URL" -f supabase/tests/rls.sql` prints PASS lines. If Docker is unavailable, apply via the Supabase MCP to a scratch branch and run the same file.

### T14 mm-agent policy (pure)
- [ ] 1. Failing `policy.test.ts`, 8 table cases: price within 25% of half-width from an edge triggers recentre; reference move above threshold; inventory skew; headroom under 10% sets `notify`; divergence at or above 80 bps picks a swap toward APRO of at most $50; swap in the last 10 blocks gives noop; cap clamp; every non-noop decision has a non-empty `reason`.
- [ ] 2. `decide(ctx: PolicyCtx): Decision` and `decideArb(ctx: PolicyCtx): Decision`; `Decision = { kind: 'noop'|'recentre'|'swap'; args?; reason: string; notify?: boolean }`. Pre-checks mirror the vault mandate using constants from `shared`.

Done: `npx vitest run apps/mm-agent/test/policy.test.ts` green.

### T15 mm-agent loop + vault client + heartbeat
- [ ] 1. Failing `loop.test.ts` with a stub vault and in-memory db: 20 blocks write heartbeat rows and no feed line; a forced trigger sends exactly one `rebalance` and writes an `actions` row with reason and tx; a `BandTooWide` revert writes a row of kind `revert` with the name and is not retried; restart with a pending tx reads `tokenId` and nonce first and sends nothing duplicate; `MM_ENABLED=0` is heartbeat-only.
- [ ] 2. Interfaces: `VaultClient { readState(): Promise<VaultState>; rebalance(a: RebalanceArgs, reason: string): Promise<Hash>; swap(a: SwapArgs, reason: string): Promise<Hash> }`; `runBlock(ctx): Promise<void>` calls `readSnapshot`, then the `steps/index.ts` array (`params`, `arb` stubs: `export async function step(ctx): Promise<void> {}`), then `decide`.
- [ ] 3. Reason hash sent to the vault is `keccak256(reason)`; the string goes to `actions.reason`. RPC errors: backoff then switch RPC; skips are logged and never more than 2 in a row. `package.json` scripts `dev:fork`, `start`.

Done: `npx vitest run apps/mm-agent/test/loop.test.ts` green; `npm run dev:fork -w apps/mm-agent` logs heartbeats against the Hardhat fork.

### T16 Signed terms (full TDD)
- [ ] 1. Failing `terms.test.ts`: changing any single field (loop over all) fails verify; wrong signer, expired `valid_until` and pinned-hash mismatch each return `{ ok: false, reason }`; valid terms return `{ ok: true, termsHash }`.
- [ ] 2. `canonicalize(t): string` (keys sorted, no whitespace, UTF-8, no `signature`), `termsHash(t): Hex`, `signTerms(t, account): Promise<Hex>` (EIP-191 over the hash), `verifyTerms(t, o: { allowSigner: Address; pinnedHash?: Hex; now: Date })`.
- [ ] 3. `scripts/publish-terms.ts` signs with the operator key from env and upserts `terms_history`.

Done: `npx vitest run packages/shared/test/terms.test.ts` green.

### T17 EAS lib
- [ ] 1. `eas.ts`: `registerSchemas()`; `attestMeterHour(r: MeterAttestInput): Promise<Hex>` (idempotent: check `hour_reports.meter_uid`, else EAS `Attested` logs for the schema by this attester in the last 2,000 blocks, else attest); `attestPaymentLink(i: PayLinkInput): Promise<Hex>` (sets `refUID` to the MeterHour UID); `readAttestation(uid: Hex)`. Schema strings per ARCHITECTURE 5; non-revocable; recipient is the vault.
- [ ] 2. `scripts/register-eas-schemas.ts` prints the schema UIDs.
- [ ] 3. Fork test: attesting the same hour twice gives one UID and one on-chain attestation; an arbitrary address can attest (settles the ARCHITECTURE 13 `unverified`); print gas for register and attest.

Done: `npx vitest run packages/shared/test/eas.fork.test.ts` green with gas printed.

### T18 HUMAN-CONFIRM: register EAS schemas on mainnet
- [ ] 1. Owner confirms gas spend. Lead runs `register-eas-schemas.ts` with the payer key and writes the UIDs to `packages/shared/src/eas-schemas.json`.

Done: `node -e` reading the EAS schema registry for each UID prints the expected schema string.

### T19 pay-agent runner + terms, meter, attest stages
- [ ] 1. Failing `hourly.test.ts` with stub stages: bad terms gives `paused_for_owner` with no attestation; `IncompleteReplay` gives no attestation; running the same hour twice gives one `hour_reports` row and one attest call.
- [ ] 2. Stage contract (T26 relies on it): `type StageName = 'terms'|'meter'|'attest'|'zero'|'mandate'|'hsp'|'paylink'|'done'`; each `stages/<name>.ts` exports `run(ctx: HourCtx): Promise<{ next: StageName; patch?: Partial<HourCtx> }>`. `hourly.ts` is a generic runner over that table and is not edited by T26. The `zero`, `mandate`, `hsp`, `paylink` stubs return `{ next: 'done' }` with status `hsp_not_wired`.
- [ ] 3. `terms`: fetch URL, `verifyTerms`. `meter`: `replayHour` then `hourAggregate`. `attest`: `attestMeterHour`, upsert `hour_reports`, then `next: 'zero'`. Run at the top of each hour; CLI flag `--hour <iso>` backfills; write a heartbeat.

Done: `npx vitest run apps/pay-agent/test/hourly.test.ts` green.

### T20 Web scaffold + public API routes
- [ ] 1. Next.js app with every web dependency installed (`@sentry/nextjs`, `@anthropic-ai/sdk`, `@playwright/test` included so later web tasks edit no dependency list). `layout.tsx` renders `components/Footer.tsx` (a stub that T45 overwrites). Create `styles/tokens.css` (neutral grey, system font; every color, size, spacing, radius, shadow and duration as a CSS variable) and `components/Icon.tsx` (`<Icon name>` rendering a neutral placeholder box); later web tasks use only these. eslint rule or grep check in CI: no hex/rgb or px literals outside `tokens.css`.
- [ ] 2. Routes per ARCHITECTURE 11: `snapshot` (cache 5 s, last good snapshot kept in memory with a timestamp), `ticks` (30 s), `feed`, `reports`, `terms` (also served at `/.well-known/bathom-terms.json` via a `next.config.ts` rewrite). Reads use the anon key; chain reads use `shared/chain`.
- [ ] 3. Handler test with stubbed readers: snapshot returns the last good copy with `stale: true` when the reader throws.

Done: `npm run build -w apps/web` passes and `curl localhost:3000/api/snapshot` returns JSON.

### T21 Public page
- [ ] 1. Failing `slider.test.ts`: on a cached tick map, p95 of 200 `counterfactual` calls under 300 ms; no NaN at $10 and $2,000.
- [ ] 2. `lib/data.ts` is the only data source for components (T41 adds a demo branch). `page.tsx`: hero (depth within 2%, with-vs-without impact for $200, capital-efficiency line), slider $10-$2,000, feed with reasons and tx links, last 24 reports with EAS and HSP links, network-split label, heartbeat line.
- [ ] 3. States verbatim from PRD F1: loading skeleton; stale `Data is 3 min old. Showing the last good snapshot.`; paused banner `Market maker paused at HH:MM. Depth now: none.`; empty feed `No hours metered yet. The first report lands at the top of the hour.` Functional styling only; the design pass comes later.

Done: `npx vitest run apps/web/test/slider.test.ts` prints p95 under 300 ms and `npm run build -w apps/web` passes.

### T50 Liquidity-by-price chart (Must, D19)
- [ ] 1. `meter/src/distribution.ts`: `liquidityByPrice(ticks, position | null, refPrice, rangePct=10, buckets=60): {priceLo, priceHi, usd}[]` from initialized ticks; test: total USD of buckets equals pool value in range within 1%, and our position adds exactly its own value.
- [ ] 2. `DepthChart.tsx`: bars per bucket (tokens only, renderer restyled via `dataviz` later), our band highlighted, with/without toggle, the line "about N% of this pool's value is within 2% of the price". No ticks or bps in labels (USD and %).

Done: `npx vitest run packages/meter/test/distribution.test.ts` passes and the chart renders on `/` in demo mode.

### T22 M1 smoke gate
- [ ] 1. Owner has said yes to running agents against mainnet. Lead starts mm-agent and pay-agent locally with env keys.
- [ ] 2. `scripts/smoke-m1.ts` asserts: vault code exists and `tokenId != 0`; at least one `recentre` action with reason and tx; an `hour_reports` row with `meter_uid`; heartbeats under 30 s old; `/api/snapshot` returns 200.

Done: `npx tsx scripts/smoke-m1.ts` prints every check OK. This closes M1.

## M2a: core flows and ops

### T23 HSP client port + 8-tool mock
- [ ] 1. Port `spikes/hsp-mcp/client.ts` and `pay.ts` into `apps/pay-agent/src/hsp/`. `runHspFlow(ctx: HspCtx, journal: Journal, deps?): Promise<HspOutcome>`. Define `Journal { write(rec: JournalRec): Promise<void>; read(hourStart: string): Promise<JournalRec | null> }` here with an in-memory implementation for tests.
- [ ] 2. Mock MCP server (Streamable HTTP) implementing `get_chain_config create_order prepare_payment finalize_payment submit_payment query_payment`, plus the 2 unconfirmed tools as placeholders (real names from `schemas.json` once allowlisted).
- [ ] 3. Test: happy path reaches `payment-safe`; quote expiry code 30043 retries at most 3; `payment-failed` is terminal with `status_reason`.

Done: `npx vitest run apps/pay-agent/test/hsp.test.ts` green.

### T24 Journal + resume (full TDD)
- [ ] 1. Failing `journal.test.ts`: a child process crashes after `submit_payment`; on restart exactly one `create_order` appears in the mock call log and polling continues to `payment-safe` (S-PAY-3).
- [ ] 2. `createJournal(db): Journal`: write-ahead `{stage, flow_id, payment_request_id, updated}` to the Postgres row and `journal.json` before each call; `resumePending(): Promise<JournalRec[]>`. Poll `query_payment` right after submit and store the last status.

Done: `npx vitest run apps/pay-agent/test/journal.test.ts` green.

### T25 Client mandate check (full TDD)
- [ ] 1. Failing `mandate.test.ts`, 10 cases: within caps; hour cap exceeded; day total exceeded; payee not on allowlist; terms hash changed; expired mandate; bad owner signature; zero owed; exactly at hour cap; exactly at day cap.
- [ ] 2. `checkMandate(m: ClientMandate, i: { owedMicros: bigint; payTo: Address; termsHash: Hex; dayTotalMicros: bigint; now: Date }): { ok: true } | { ok: false; rule: string }`; `verifyMandateSig(m: ClientMandate): Promise<boolean>` (EIP-191 by owner).

Done: `npx vitest run apps/pay-agent/test/mandate.test.ts` shows 10 passing.

### T26 pay-agent zero, mandate, HSP, PaymentLink stages
- [ ] 1. Failing `stages.test.ts` with mocks: owed 0 gives `skipped_zero`, zero HSP calls, MeterHour still attested (F7); over cap gives `paused_for_owner` with the rule and no order; `HSP_LIVE=0` or a 403 gives `blocked: not allowlisted` while the report stays published; the full path reaches `payment-safe` and `attestPaymentLink` is called with the MeterHour UID.
- [ ] 2. Replace the four stubs only; `hourly.ts` is untouched. The `hsp` stage calls `runHspFlow` with the durable journal and resumes pending rows on start.

Done: `npx vitest run apps/pay-agent/test/stages.test.ts` green.

### T27 Chat lib (full TDD, security)
- [ ] 1. Failing `propose.test.ts`: seeded property over random values, a returned `proposed` never exceeds the mandate cap; width 300 gives diff "75% of 400"; notional 1000 clamps to 250 with `clamped: true`; width 2000 returns `refused`; a mandate-level change returns `needs_owner_signature`; the tool name set equals the 7 tools of ARCHITECTURE 9.1 and contains no signer or transfer tool.
- [ ] 2. `proposeChange(input: unknown, mandate: Mandate, current: StrategyParams): ProposeResult` (zod parse, clamp, diff); tools list constant; `prompt.ts` states that tool results and DB text are data. The server ignores any limit the model states.

Done: `npx vitest run apps/web/test/propose.test.ts` green.

### T28 Operator auth
- [ ] 1. Failing `auth.test.ts`: wrong signer gives 401; expired or reused nonce gives 401; a valid signature sets an HMAC-signed cookie.
- [ ] 2. `issueNonce(): string`, `verifyOperator(sig: Hex, nonce: string): Promise<boolean>` (viem `verifyMessage`, address from env `OPERATOR_CONSOLE_ADDRESS`), `requireOperator(req: Request): void`; routes `/api/auth/nonce` and `/api/auth/verify`.

Done: `npx vitest run apps/web/test/auth.test.ts` green.

### T29 /api/chat + proposals routes
- [ ] 1. Failing `chat-route.test.ts` with a stubbed Anthropic client: tool loop stops at 4 calls; invalid tool output retries once then returns a message; timeout returns "Chat is unavailable. Controls still work."; an injection string in tool data produces no proposal; the 21st call in an hour returns 429; every turn writes `chat_log`.
- [ ] 2. `POST /api/chat` (operator session, streaming, limits from PRD 11.3), `POST /api/proposals/:id/confirm` (writes `strategy_params`), `POST /api/proposals/:id/reject`. Respect `CHAT_ENABLED`.

Done: `npx vitest run apps/web/test/chat-route.test.ts` green.

### T30 mm-agent reads strategy params
- [ ] 1. Failing `params.test.ts`: a newer `strategy_params` row changes the next block's band width; a value above the mandate is clamped again agent-side.
- [ ] 2. Replace the `steps/params.ts` stub only.

Done: `npx vitest run apps/mm-agent/test/params.test.ts` green.

### T31 Console chat UI
- [ ] 1. Failing `diff.test.ts`: diff copy for width 3% reads `Widening to ±3% would use 75% of your width limit`; `buildSetMandateCall(m: Mandate): { to: Address; data: Hex }` encodes `setMandate` and decodes back equal.
- [ ] 2. Chat panel, diff card (current, proposed, limit, headroom), Confirm and Reject (T29 routes), a "Needs owner wallet signature" button that sends the call from the browser wallet. Refusals show the limit named.

Done: `npx vitest run apps/web/test/diff.test.ts` green and `npm run build -w apps/web` passes.

### T32 Eval set and scorer
- [ ] 1. `evals/chat-cases.json`: 25 cases in the PRD 11.2 split (5/3/3/5/3/2/4) including the five written examples.
- [ ] 2. `run.ts`: drives the chat runner (T27, T29) against a fixture state, scores per category, prints a table; exits 1 below 22/25 overall or below 25/25 on cap and injection cases.

Done: `npm run eval` prints the per-category table and exits 0 (needs the Anthropic key).

### T33 `bathom-verify` CLI
- [ ] 1. Failing tests: a matching fixture prints `blocksInBand 1692 (attested 1692)  owed 940000 micros (attested 940000)  samplesHash match` and exits 0; a one-field mismatch exits 1 with a field diff; unknown `meterVersion` names the version; a failing first RPC falls back to the second.
- [ ] 2. `verifyAttestation(uid: Hex, o: { rpcs: string[] }): Promise<VerifyReport>` reads EAS, fetches terms by hash (web `terms_history`), replays and aggregates with `packages/meter`. `bin` entry `bathom-verify`.

Done: `npx vitest run packages/verify` green; after T22, `npx tsx packages/verify/src/cli.ts <uid>` exits 0 on a real hour.

### T44 `render.yaml` + CI
- [ ] 1. `render.yaml`: `bathom-web` (paid, health `/health`), `bathom-mm-agent` (paid worker), env groups `shared-public mm-secrets web-secrets`; secrets `sync: false`. pay-agent runs on a VPS with a fixed IP (D17): `apps/pay-agent/Dockerfile` + `deploy/pay-agent.service` (systemd, restart always) + `deploy/README.md` (provision, env file mode 600, update = `git pull && docker build && systemctl restart`).
- [ ] 2. `.github/workflows/ci.yml`: lint, typecheck, unit, fork (`RPC_URL` secret), migration check, build; eval nightly and non-blocking.

Done: `render blueprints validate render.yaml` passes and `npm run lint && npm run typecheck && npm run test:unit` pass locally.

### T45 Sentry, health, footer, flags, gas alert
- [ ] 1. `/api/health` and `/health` return commit, DB ok, last block, heartbeat ages. The Footer shows `mm-agent seen N s ago`. Sentry for web and both workers via `node --import` preload (no edits to worker entry files).
- [ ] 2. `flags.ts`: `flag(name): boolean` for the five flags; each off state shows a labelled static state. `scripts/gas-check.ts` alerts under 7 days of gas for both wallets.
- [ ] 3. Test: the health route returns `db: false` when the DB stub throws.

Done: `npx vitest run apps/web/test/health.test.ts` green and `curl localhost:3000/health` shows commit and heartbeats.

### T46 HUMAN-CONFIRM: provision Render and Supabase
- [ ] 1. Owner confirms plans: Render web + mm-agent ($7 each), Supabase Free (D18; upgrade only if the smoke test sees a pause), one ~$5 VPS with a fixed IP for pay-agent (D17). Create the Supabase project and run `supabase db push`; create the Render services from the blueprint; fill env groups (operator key into `mm-secrets`); on the VPS install Docker, put the payer key in `/etc/bathom/pay-agent.env` (mode 600), start `pay-agent.service`.
- [ ] 2. The owner adds the VPS's fixed IP as a **new row** in the HSP QA sheet (Team `Bathom`, Environment `QA`; never edit an old row). Until a ✅ appears, pay-agent runs with `HSP_LIVE=false` or from the allowlisted home IP.

Done: the Render dashboard lists three services, `supabase migration list` shows 0001 and 0002 applied, the VPS IP is on the HSP sheet, and `systemctl status pay-agent` is active.

### T47 Deploy, health, rollback drill, uptime ping
- [ ] 1. Push to `main`; confirm `/health`; roll back to the previous deploy and forward again; owner creates the external 5-minute uptime ping on `/health`.

Done: `curl https://<web>/health` returns `"db":true` with heartbeat ages under 30 s (mm-agent) and 10 min (pay-agent). Target live by 12-01 12:00 WIB.

## M2b: remaining Must features

### T34 Arb step + APRO read
- [ ] 1. Failing `arb.test.ts`: divergence of 80 bps or more sends a swap toward APRO of at most $50; below threshold logs the detection with no trade; a swap in the last 10 blocks gives noop; `ARB_ENABLED=0` never swaps; feed line matches the PRD F3 format.
- [ ] 2. `apro.ts`: `readApro(): Promise<{ price: number; updatedAt: number } | null>` (EOA read, port from `spikes/depth-meter`). Replace the `steps/arb.ts` stub only.

Done: `npx vitest run apps/mm-agent/test/arb.test.ts` green.

### T35 Console vault page
- [ ] 1. Band, inventory, fees, IL and mandate headroom bars; Pause and Unpause (owner browser wallet; button disabled with its reason when already paused); `trip()` button using the visitor wallet or showing calldata plus a Blockscout write link.

Done: `npm run build -w apps/web` passes; the lead records Pause working against a Hardhat fork.

### T36 Revert-demo and record-action scripts
- [ ] 1. `revert-demo.js`: operator sends `rebalance` with a 401-tick band and explicit `gasLimit` so it mines and reverts with `BandTooWide(401,400)`. `scripts/record-action.ts <kind> <tx> <reason>` inserts an `actions` row.

Done: on the fork, `revert-demo.js` prints a tx with status 0 and the revert name.

### T37 HUMAN-CONFIRM: deliberate reverted mainnet tx
- [ ] 1. Owner confirms (small gas). Run `revert-demo.js` on mainnet, then `record-action.ts revert <tx> "Range wider than 4%. Mandate limit is 4%. The vault rejected it"`.

Done: Blockscout shows the failed tx and the feed shows its line.

### T38 HUMAN-CONFIRM: kill switch and zero-pay hour
- [ ] 1. Owner confirms. Owner presses Pause in the console just after an hour starts, leaves it for the whole hour, then presses Unpause.

Done: Blockscout shows both txs; the hour report reads 0 of 1,800 and the pay-agent journal shows `skipped_zero` with no HSP call.

### T39 HUMAN-CONFIRM: enable arb live
- [ ] 1. Owner confirms up to $50 per swap. Set `ARB_ENABLED=1` in `mm-secrets`.

Done: `/health` shows the flag on and the feed shows a `Swapped ...` line or a logged detection.

### T40 Record demo hour
- [ ] 1. `scripts/record-demo.ts <fromBlock> <toBlock>` writes `data/demo-hour.json` (samples, tick map, position, expected meter output) from archive data of one live hour, plus `data/demo-hour-paused.json` (paused at minute 2).
- [ ] 2. `packages/meter/test/demo-hour.test.ts`: `hourAggregate` on each file equals its stored expected output.

Done: `npx vitest run packages/meter/test/demo-hour.test.ts` green.

### T41 Demo mode
- [ ] 1. `?demo=1` or `DEMO_MODE_DEFAULT=1`: `lib/data.ts` reads `/api/demo/hour`; the slider uses the recorded tick map; the label `Replay of recorded hour, not live` is persistent; seed rows show only in demo mode.
- [ ] 2. Test: with network requests blocked, the data layer returns the recorded hour.

- [ ] Add `npm run demo:reset` (and a console button calling the same route): clears demo session state and chat history, reloads the seeded hour (docs/LAUNCH.md 2.4).

Done: `npx vitest run apps/web/test/demo.test.ts` green.

### T42 Client console + over-cap approve (F9)
- [ ] 1. Failing `approve.test.ts`: approve with a bad owner signature gives 401; a good signature raises the cap once and the held hour pays once, idempotent on `hour_start`.
- [ ] 2. `/client` page shows `Owed 3.20 USDC. Hourly cap is 2.00. Payment paused until the owner approves.` with Approve and Reject; `POST /api/client/approve`.

Done: `npx vitest run apps/web/test/approve.test.ts` green.

### T43 Playwright e2e
- [ ] 1. One test in demo mode, fresh context, no login: hero numbers visible; moving the slider changes the impact text; the feed has a line with a tx link; a report row links its attestation; the demo label is present.

Done: `npx playwright test -c apps/web/playwright.config.ts` exits 0.

### T48 Post-deploy e2e + scheduled production smoke
- [ ] 1. GitHub Actions: run the T43 test with `BASE_URL` = live URL after each Render deploy (deploy hook or `workflow_dispatch`), plus a cron smoke (daily; hourly from 2026-12-03 00:00 to 12-06 23:00 UTC) that checks `/health`, heartbeat age under 120 s, and the latest hour report under 2 h old. Failures email the owner.

Done: a manual `workflow_dispatch` run against the live URL is green. (M2b, depends T43, T47; owns `.github/workflows/smoke.yml`; 1.5 h)

### T49 README
- [ ] 1. README: one-paragraph story with measured numbers, live link, verify-it-yourself (`npm run verify -- <uid>`, Blockscout links), architecture diagram from ARCHITECTURE, setup (`npm install && npm run setup`), test commands, honest-scope table, tracks. Hero image and GIF slots left for the design pass. Verified on a clean clone.

Done: fresh clone + README setup steps run green; every link resolves. (M2b, depends T22, T33; owns `README.md`; 1.5 h)

### T51 Outside-client quickstart (L2)
- [ ] 1. `docs/CLIENT-QUICKSTART.md` + `scripts/client-quickstart.ts`: clone, set your own payer key and QA USDC, pin our terms hash, run pay-agent for one hour (`npm run client -- --hours 1`), see your MeterHour and HSP payment on our page under "Outside clients". Their key never touches our hosts; their IP needs its own HSP sheet row or they run from our VPS image.
- [ ] 2. The page lists attestations by any attester for our terms hash, labelled with the attester address.

Done: a second key (not ours) produces one MeterHour on mainnet and the page shows it under "Outside clients".

### T52 Run history page (L3)
- [ ] 1. `/history`: hourly rollup for the last 48 h (blocks in band per hour, owed, payment status, recentres, pauses), each row linking its attestation and txs.

Done: `npm run build -w apps/web` passes and `/history` lists at least 24 real hours before submission.

### T53 HUMAN-CONFIRM: HSP live gate (L1), target 12-01 12:00 WIB
- [ ] 1. With the VPS IP ✅ on the sheet and `HSP_LIVE=true`: at least 3 real metered payments reach `payment-safe` with `attribution_verified: true`, one partial hour (< 100%) and one zero-pay hour (no order). Record flow ids and tx hashes in DECISIONS/README.

Done: `query_payment` output for 3 payments pasted into PROGRESS.md.

## Should tier (optional; start only after the M1 and M2a gates pass; cut in the order S3, S2, S4)

S4 (open market, L5) go/no-go: start it at 12-01 18:00 WIB only if M2b is done except T37-T39 and T53; otherwise drop it.

| ID | Title | Depends | Files owned | h |
|---|---|---|---|---|
| S2 | WETH/USDT second pool (F12): pool param in config, `pool` proposal enum live; a second vault deploy is HUMAN-CONFIRM | T50 | Public liquidity-by-price chart (with/without toggle) | M1 | T10, T21 | 4 | `apps/web/components/public/DepthChart.tsx`, `packages/meter/src/distribution.ts`, `packages/meter/test/distribution.test.ts` | 2 |
| T22 | `shared/src/chains.ts` (edit), `apps/mm-agent/src/config.ts` (edit) | 3 |
| S3 | APRO on-chain check (F13): `maxTwapAproDevBps` in a v2 vault; only if APRO whitelists the vault | T04 | `packages/contracts/contracts/BathomVaultV2.sol`, `test/aproCheck.test.js` | 3 |
| S4 | Open market (F11): several MM terms, client picks, reputation from MeterHour history | T16, T21 | `apps/web/app/market/**` | 3 |

Done for each: its own test passes (`npm test -w packages/contracts -- --grep apro` for S3) or `npm run build -w apps/web` passes (S4); S2 passes `npx vitest run apps/mm-agent`.

## Self-review

- Coverage: S-VAULT-1..7 and 5b (T02-T04), S-METER-1..3 (T09, T10, T12), S-ATTEST-1 (T17), S-PAY-1..3 (T25, T26, T24), S-TERMS-1 (T16), S-CHAT-1 (T27, T29, T32), S-WEB-1..2 (T21, T43), S-VERIFY-1 (T33), S-DEMO-1 (T41), S-TEST (T44). Flows F1 (T21), F2 (T15), F3 (T34), F4 (T36, T37), F5 (T04, T35, T38), F6 and F7 (T19, T26, T38), F8 (T27-T31), F9 (T42), F10 (T33), F-DEMO (T40, T41). Flags and observability T45; deploy and rollback T44, T46, T47.
- ARCHITECTURE section 17 open items are resolved inside tasks: observe cost (T11), replay exactness (T12), EAS open attester and gas (T17), router vs pool swap (T03), console auth (T28).
- Out of this plan: video, roadmap and submission copy (docs/LAUNCH.md, docs/submission/), and the 12-01 design pass.

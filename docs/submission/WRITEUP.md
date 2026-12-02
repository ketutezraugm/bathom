# Bathom: project write-up

Bathom is a market-making agent that keeps liquidity in HSKSwap pools inside on-chain limits, and a client payment agent that measures that liquidity from the pool and pays for it through HSP, block by block, only for what was there. Entered in Track 1 (AI Agent Trading) and Track 2 (Agent Payments and A2A). Name, HSP `merchant_name` and team name: `Bathom`.

We run both agents in this demo; in production they belong to different companies. The vault is on HSK mainnet (chain 177) with $168.43 of real capital. HSP payments run on the QA network (Ethereum Sepolia, Circle's test USDC), as the organisers' Q&A allows. We make no profit or yield claims. Market numbers in the Story were measured on 2026-11-28; the with-and-without impact was re-measured live on 2026-12-02 (below); live figures are on the page.

Demo video (2:10): https://youtu.be/aI73J5zUJRM

## Story

On 2026-11-28 we measured HSKSwap's pools. We expected an empty exchange. It holds about $1M across three live pools, and almost none of it is near the price.

| Measure | Value |
|---|---|
| TVL, three live pools | about $1M ($835k WHSK/USDT, $89k WBTC/USDT, $83k WETH/USDT) |
| WHSK/USDT liquidity within 2% of price | $8.3k of $835k (1%) |
| WBTC/USDT (0.3%): TVL, within 2%, swaps in 7 days | $89k, $0.9k, 11 |
| Price impact of a $200 WBTC sell on that pool | 0.445% before the fee |
| Same sell with $500 added at plus or minus 2% | 0.302% |

The liquidity exists. It sits in full-range positions, so a trader pays for depth that is spread over prices they never reach. A concentrated position puts about 100 times more of its capital near the price: $500 at plus or minus 2% adds about what $50k of full-range liquidity adds there.

The second problem is on the buying side. A project that hires a market maker pays a retainer and receives a report written by the market maker. Bathom puts both sides in software. The market-making agent holds a band around the 30-minute pool price. The payment agent replays every block of the hour from a public RPC, counts the blocks where depth was inside the band, attests the count on EAS, and pays through HSP for that share of the retainer. A paused hour pays 0 and creates no order.

## What it does

- Market-making agent: Reads the pool every 2-second block, recentres the band when price nears an edge or the reference moves, and writes each action to a public feed with its reason and tx hash.
- BathomVault: The contract holding the funds. It enforces the mandate: band width at most 400 ticks (plus or minus 2%), centre within 50 bps of the pool's 30-minute TWAP, notional at most $250, swaps at most $50 with a 30-block cooldown. The operator key can rebalance and swap, nothing else.
- Kill switch and stop-loss: The owner can pause. Anyone can call `trip()` once vault value falls below 90% of its high-water mark.
- Metering: `packages/meter` computes in-band depth per block with the same V3 math as QuoterV2 (matched to the raw unit in a spike) and the counterfactual price impact with and without our position.
- Hourly attestation: One EAS attestation per hour per terms hash, so anyone can look up what was claimed.
- Payment agent: Fetches signed terms from a well-known URL, checks the hash, applies the client's caps and payee allowlist, then runs the HSP flow: `create_order`, `prepare_payment`, `finalize_payment`, `submit_payment`, `query_payment`.
- Public page: No login. Depth, a size slider for the with-and-without impact, the action feed, the hourly reports.
- `bathom-verify`: `npm run verify -- <attestationUID>` re-meters the hour from a public RPC and exits 1 on any mismatch.
- Chat: The operator asks for a change, sees the diff against the mandate, and confirms. Claude proposes only; no tool can move funds. Mandate changes need the owner's wallet signature.

## How we built it

TypeScript npm-workspaces monorepo, viem, Hardhat 2.30 for contracts and fork tests, Next.js and Supabase for the web side, Render for the web service and two separate background workers (one per agent, two keys), so the two-company separation is real in the deployment. Claude `claude-haiku-5-5` powers chat. EAS is the predeployed contract at `0x4200...0021`.

Spike measurements that shaped the build: the vault minted, rebalanced and pulled an HSKSwap V3 position on a mainnet fork in 8 of 8 checks (gas: mint 611k, rebalance 573k, swap 126k). The chain's RPC is archive, `getLogs` is capped at 5,000 blocks, and one multicall per block takes about 130 ms, which fits a 2-second block.

On-chain proof: [vault 0xe7b4…c86B](https://hsk.blockscout.com/address/0xe7b4203A48C0bE932eC6ec33523E1745a809c86B#code), first position [0xb640…e444](https://hsk.blockscout.com/tx/0xb6409aac1a289416e9fc51b712e81e26dfedfe030339b3eef5feabf5a5f0e444) (tokenId 38), re-mint after the paused hour [0xb4a1…f362](https://hsk.blockscout.com/tx/0xb4a1707802afa36cfd049e77b40714a4d2ca04d5b8783c74a62dadfeda10f362) (tokenId 39), ratio swaps [0xf178…ecff](https://hsk.blockscout.com/tx/0xf178f59c9aa21f33ebaaed95a567511e3ffaadab012122f1a0b58f3b7aebecff) and [0xdee9…a101](https://hsk.blockscout.com/tx/0xdee941d59c26ee6c8546ce7baad6f7cacddbad26d76540d45a60300d51dda101), reverted out-of-mandate tx [0x2834…95ab](https://hsk.blockscout.com/tx/0x2834f34bcbd6d54c4e66777d9e7b5da16fdc1879e2fb704dd1e984577ec495ab), owner pause [0xec15…7015](https://hsk.blockscout.com/tx/0xec1563e7453e659b0fb53b274763eb4a5b0c297c835075b25d819465396e7015), a full metered hour: MeterHour `0xfa9f1be2…494f` in [0x5bc9…07c9](https://hsk.blockscout.com/tx/0x5bc937d4a00813d6e9b8d4dbd1d00d28765a2ddb1cad315cf622f114df2a07c9) (1,800 of 1,800 blocks, $1.00, re-checked by `npm run verify`), first HSP payment [Sepolia tx 0x36ab…2215](https://sepolia.etherscan.io/tx/0x36ab254172930031b98ba4e319b4e324fdb26cf0382013d545d1489ad9942215) (12-02, $0.01 live-gate test), 219 unit tests and 34 fork tests, chat eval 24 of 25 on `claude-haiku-5-5`.

## Challenges

The premise was wrong, and the spikes caught it. We started from "HSKSwap is nearly empty": DefiLlama and GeckoTerminal showed about $1.5k in the largest WHSK pool. Neither tracks it. Reading the chain directly, WHSK/USDT holds $835k. With $200 on a $835k pool, our capital changes price impact by about 0.001 points, so the planned before-and-after story was false on that pool. We changed the story to idle liquidity and moved the demo to WBTC/USDT, where $200 matters. Measured live on 2026-12-02 16:20 UTC with our band in the pool: a $200 sell moves the price 0.333% with our position and 0.442% without it, a 25% cut (a quote computed from the pool's ticks, not a trade).

APRO blocks contract readers. APRO's `latestRoundData` reverts `No access` for contracts, while EOAs and plain `eth_call` work. An on-chain mandate cannot read it unless APRO whitelists the vault. APRO is also slow: a 0.5% deviation threshold and a 24-hour heartbeat, and it was 12 hours stale when we tested. So the vault's on-chain reference is the pool's own 30-minute TWAP, and APRO is read off chain as a fair-value signal. We have not asked APRO to whitelist the vault yet. Until then, the swap rule "toward the APRO price" is the agent's rule, not the contract's, and the vault caps swap size, frequency and distance from TWAP instead.

HSP needs an allowlist. The HSP QA server returned 403 from our IP (Cloudflare). We built the full 8-tool flow with a journal and resume logic, then requested allowlisting through the public QA sheet. Render's egress IPs change, so the payment agent runs on a fixed-IP VPS (D17), allowlisted on 12-01. Status: live. The first payment reached `payment-safe` on 12-02 ([Sepolia tx 0x36ab…2215](https://sepolia.etherscan.io/tx/0x36ab254172930031b98ba4e319b4e324fdb26cf0382013d545d1489ad9942215)). The first live run showed two things the docs do not mention: HSP quotes a small fee over the cart total (10,004 raw units for $0.01, so the agent allows at most 0.5% over what is owed), and `query_payment` on one long-lived session kept answering `payment-included` after the payment was safe, so each poll opens a new session.

Low volume. The WBTC pool saw 11 swaps in 7 days, so fee income is small. Metering does not depend on trades: it measures whether depth was present. So the product charges for depth held, not volume.

Thin pools can be pushed around. A 30-minute TWAP on an $89k pool can be nudged. The defences are the 50 bps centre limit, the $50 swap cap, the $250 notional cap and `trip()`. The worst case is bounded by those caps, not by anything we hope the agent does.

## What's next

Should tier, in order, only after the Must slice is stable.

1. Open liquidity market: Several market makers publish terms; a client picks. The terms endpoint and attestations already work as the agent-to-agent contract, since HSP has no A2A API.
2. Reputation: An ERC-8004-style record built from each maker's MeterHour history: blocks held over blocks promised.
3. More pools: WETH/USDT next ($83k TVL, 66 swaps in 7 days), then WHSK/USDT with a larger mandate.
4. APRO on chain: If APRO whitelists the vault, add the oracle check to the contract.
5. **Longer public run history**, 24 to 48 hours and beyond.

Could, if time: CCIP depth sourcing and a Supra pull oracle as fallback. Won't: our own token, profit claims, an LLM that moves funds.

Roadmap and dates: the list above.

## Prize tracks

### Track 1: AI Agent Trading

Profitability is not a criterion (organiser Q&A, Q28); functionality and risk design are.

| Requirement | Feature | Evidence |
|---|---|---|
| Autonomous agent on HSKSwap | mm-agent on Render, no human in the loop | Heartbeats on the page; running unattended since 2026-12-02 09:40 UTC |
| Monitor | Per-block multicall of pool, position, TWAP and APRO | Heartbeat written every loop; 0-2 s old on `/health` while live (loop time itself `unverified`) |
| Analyse on-chain data | Oracle divergence, inventory skew, recent volatility, each logged with value and threshold | Each action and its reason on the live page (Agent actions) |
| Signals and execute | Deterministic policy with a reason string; `rebalance` and `swap` through the vault | First mint [0xb640…e444](https://hsk.blockscout.com/tx/0xb6409aac1a289416e9fc51b712e81e26dfedfe030339b3eef5feabf5a5f0e444); swaps [0xf178…ecff](https://hsk.blockscout.com/tx/0xf178f59c9aa21f33ebaaed95a567511e3ffaadab012122f1a0b58f3b7aebecff), [0xdee9…a101](https://hsk.blockscout.com/tx/0xdee941d59c26ee6c8546ce7baad6f7cacddbad26d76540d45a60300d51dda101) |
| Arbitrage or spread detection | Pool vs APRO divergence above 80 bps triggers a swap of up to $50 | Live 12-02 14:13 UTC, pool 2.4% above reference: sold WBTC [0x7b97…45f9](https://hsk.blockscout.com/tx/0x7b97222e74e02ea3995fcbd5334b04e3d402cd534d9043f74e74267d606345f9) ($50) and [0xbd4d…89fe](https://hsk.blockscout.com/tx/0xbd4ddbbccf4ef34a682654d7ce43e01ab313f098153cd92d22c1549804be89fe) ($34) |
| Strict risk control | Mandate in contract with named reverts for every rule | [0x2834…95ab](https://hsk.blockscout.com/tx/0x2834f34bcbd6d54c4e66777d9e7b5da16fdc1879e2fb704dd1e984577ec495ab), `BandTooWide(401, 400)`; 34 fork tests |
| Stop-loss | `trip()` at 90% of high-water mark, callable by anyone | Fork test (`packages/contracts/test/safety.test.js`); not triggered live |
| Kill switch | Owner-only `pause()` | [0xec15…7015](https://hsk.blockscout.com/tx/0xec1563e7453e659b0fb53b274763eb4a5b0c297c835075b25d819465396e7015), sent from the console |
| Conversational UI: positions, PnL, parameters | Chat read tools and `propose_change` over notional, band width, recentre threshold, swap cap and pool; diff and confirm | Eval 24 of 25 on `claude-haiku-5-5`, no cap breaches (`npm run eval`); PnL shows fees and impermanent loss, never APY |

### Track 2: Agent Payments and A2A

| Requirement | Feature | Evidence |
|---|---|---|
| Payment Agent reads the receiving agent's terms | Signed terms JSON at `/.well-known/bathom-terms.json`; EIP-191 signature checked and hash pinned; tampered terms are rejected and a changed hash pauses payment | `packages/shared/test/terms.test.ts`, `apps/pay-agent/test/hourly.test.ts`; live terms hash `0x91b0…240d` |
| Creates a Payment Mandate | HSP Payment Mandate from `prepare_payment` and `finalize_payment`, plus the client's own mandate with hourly and daily caps and a payee allowlist | Live mandate #1: $1.00/h, $24/day, payee `0xF055…69b2` only, pinned to terms `0x91b0…240d`, signed by the client owner `0xcE90…6BaE` |
| Wallet signature | Pay-agent EOA signs the EIP-712 payment data with viem; the owner wallet signs mandate changes. A plain EOA works: on the first live payment the EOA signed EIP-3009 and HSP's relayer paid the gas | [Sepolia tx 0x36ab…2215](https://sepolia.etherscan.io/tx/0x36ab254172930031b98ba4e319b4e324fdb26cf0382013d545d1489ad9942215) |
| HSP Gateway executes on chain | HSP MCP tools through the official MCP SDK; status reaches `payment-safe` | flow `ff21bcbe-fbc9-48a8-b9f6-ddaa36d904ed`, [Sepolia tx 0x36ab…2215](https://sepolia.etherscan.io/tx/0x36ab254172930031b98ba4e319b4e324fdb26cf0382013d545d1489ad9942215) |
| HSP used | Every nonzero hour goes through HSP; no other payment path exists in the code | Repo search |
| Agent-to-agent | Two workers, two keys; terms endpoint plus EAS attestations form the contract between them | Architecture doc |
| Network split | Vault on 177, HSP on QA testnet, labelled on every payment line | Page |

Also built: a zero-pay hour that creates no order, an over-cap payment that pauses for the owner, and a verifier anyone can run.

### Real vs simulated

| Item | Status |
|---|---|
| Vault, position, recentres, swaps | Real, mainnet 177, $168.43 |
| Metering and attestations | Real, EAS on mainnet 177 (schemas registered 11-30) |
| HSP payments | Live on the QA network (Ethereum Sepolia) |
| Client and market maker | Both run by us for the demo |
| Replay (`?demo=1`) | Recorded, labelled |

## Links

Repo https://github.com/ketutezraugm/bathom, live app https://bathom-web.onrender.com, demo video https://youtu.be/aI73J5zUJRM.

# Vault fork spike result

**Verdict:** feasible. Mint, rebalance (decrease + collect + burn + mint), and pause all work on an HSK mainnet fork through HSKSwap's NPM. All mandate checks revert with named errors. One blocker is the APRO feed access control (below).

Run: `cd spikes/vault-fork && npm i && npx hardhat test` (optionally `FORK_BLOCK=<n>`).

## Checks (8/8 pass)
a) mint in-mandate, b) rebalance, c) `BandTooWide`, d) `CenterOffOracle`, e) `StaleOracle`, f) pause (position burned, `tokenId=0`, tokens back in vault; dust is 2 wei), g) `NotOperator`. Also covered: `NotionalTooHigh`, `Paused`.

## Numbers
- Gas: mint 611,495; rebalance (exit + mint) 573,368; swap 126,138.
- Pool WHSK/USDT 3000: token0 WHSK (18 dec), token1 USDT (6 dec), tickSpacing 60, tick about -301,620, liquidity about 1.476e18 (thin).
- $200 sell (2,502 WHSK): got 198.73 USDT, pool price moved -0.095% (tick -301,620 to -301,630). Pool price 0.07971 vs APRO 0.07993 (0.27% apart).
- APRO feed: 8 decimals. Rounds are about 24 h apart (86,400 s heartbeat), with some earlier deviation-triggered updates (24k to 60k s gaps). The feed was 44,500 s old at the fork.

## Gotchas
1. **APRO feed blocks contracts.** `latestRoundData()` reverts `No access` for a contract caller. EOAs work. The feed sits behind a Chainlink SimpleReadAccessController (0xb22daaaadA8a6d55B150874a1E730161cB9846BC, owner 0x9876742000de2561586a59f33cd2a4155abac7a7). The test impersonates the owner and calls `addAccess(vault)`. On mainnet, APRO must whitelist the vault, or the mandate has to take an off-chain price instead. This is the main open risk.
2. Staleness: with a 24 h heartbeat, `maxStaleness` must be above 86,400 s. The test uses 86,400 against a 44,500 s old feed. That is not a tight guard.
3. Hardhat needs `chains: {177: {hardforkHistory: {cancun: 0}}}`, or fork calls fail with "No known hardfork for execution on historical block".
4. The public RPC forked at latest without problems, no archive error. Performance warning only. Windows had no issues (Hardhat 2 via npm, no Foundry).
5. The NPM ABI matched Uniswap v3: `mint`, `decreaseLiquidity`, `collect`, `burn`, `positions`, `deadline` fields all identical. `mint` pulls via transferFrom, so no `onERC721Received` is needed (the vault is `recipient`; it never receives a safe transfer in this flow).
6. Mandate definitions: `maxWidthBps` is the max (upper - lower) in ticks, about 1 bp each, so 400 is about 4% total (+-2%). Center deviation is computed from the band's mid-tick sqrt price vs the oracle sqrt price (about 2x for price). Decimals 18/6/8 are hardcoded. Notional is the desired amounts at the APRO price, in USDT 6-decimal units.
7. Rebalance does not swap, so tokens must already be in the vault in the right ratio. Leftover tokens stay in the vault.

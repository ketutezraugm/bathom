# HSKSwap contract addresses (research, raw)

Status key: VERIFIED-SRC = address appears in a public repo constant and matches the explorer/bytecode checks noted; REPO = address from a public repo only, not independently checked; UNVERIFIED = not found.

## HashKey Chain mainnet (chain 177)

| Role | Address | Status | Source URL |
|---|---|---|---|
| Factory (UniswapV3Factory fork) | 0x972cA9D1662F5e029cD18327D29026532E84c742 | REPO. Explorer source for IUniswapV3Factory seen on Blockscout API response, not confirmed against the address itself | https://raw.githubusercontent.com/danielamodu/Tranche/main/agent/src/hskswap.ts (constant `CANONICAL_CHAIN_177_HSKSWAP.factory`) |
| QuoterV2 | 0x603f70466fDdbE3F238220B9a74FFF419a2BbFDD | REPO | https://raw.githubusercontent.com/danielamodu/Tranche/main/agent/src/hskswap.ts |
| SwapRouter02 | 0x2c16f75b95Cf1390c328aB70e2CEE7f4b80bD8F3 | REPO. Eshan276 comment says bytecode verified (selectors, WETH9()) | https://raw.githubusercontent.com/danielamodu/Tranche/main/agent/src/hskswap.ts ; https://raw.githubusercontent.com/Eshan276/omeswap-hsk/main/lib/dex/hskswap.ts (comment) |
| Multicall3 | 0xcA11bde05977b3631167028862bE2a173976CA11 | REPO (standard Multicall3 address) | https://raw.githubusercontent.com/danielamodu/Tranche/main/agent/src/hskswap.ts |
| WHSK (WETH9) | 0xB210...1Cf1 (full address NOT captured) | PARTIAL. Eshan276 comment: router WETH9() returns 0xB210…1Cf1 | https://raw.githubusercontent.com/Eshan276/omeswap-hsk/main/lib/dex/hskswap.ts (comment) |
| UniversalRouter | UNVERIFIED, not found. Router in use is SwapRouter02 | UNVERIFIED | - |
| NonfungiblePositionManager | UNVERIFIED (router has callPositionManager; address not captured) | UNVERIFIED | - |

## HashKey Chain testnet (chain 133)

UNVERIFIED. Nothing found. Surajgore007/Hsk_chain README says HSKSwap testnet has its own seeded pool but gives no addresses in the snippet read: https://github.com/Surajgore007/Hsk_chain

## Frontend and docs

- Swap app: https://app.hskswap.com/swap (Eshan276 repo constant, REPO)
- Positions/pools: https://app.hskswap.com/positions (same)
- Developer docs for HSKSwap: not found. Integration guide in a hackathon repo: https://github.com/tmanas06/omnivalut-ai/blob/main/docs/HSKSWAP_INTEGRATION.md (not fetched; GitHub API unreachable from sandbox)
- HSP Developer Manual: hashfans.io top nav links to https://hashfans.io/docs (nav link list from scrape of https://hashfans.io). The HSP manual specifically was NOT confirmed on that page; it is the /docs page, unverified.

## Pools (mainnet, from repo constants only; TVL not read)

| Pair | Fee | Pool address | TVL | Source |
|---|---|---|---|---|
| WHSK/USDT | 0.30% (3000) | 0x4ff515761864e7838B0AdB8b5b2B8B7A068905dC | UNVERIFIED | https://raw.githubusercontent.com/danielamodu/Tranche/main/agent/src/hskswap.ts |
| WETH/USDT | 0.30% | 0xb92b79ed6b370D5cFee2E14B1D0983C258304C16 | UNVERIFIED | same |
| WBTC/USDT | 0.30% | 0xd9EA2cE468957Ba49cCC38C4758Ed6ecD561449A | UNVERIFIED | same |

Fee tiers enabled on the factory per Eshan276 repo: 100, 500, 3000, 10000 (REPO).

## Still missing
- Testnet (133) addresses, full WHSK address, UniversalRouter, NonfungiblePositionManager, TVL figures, HSP manual URL.
- Explorer verification of each address (Blockscout API responses were too large to parse inline).

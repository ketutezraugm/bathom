# HSK Chain sponsor tech research (verified 2026-11-28)

Note: docs.hashkeychain.net redirects to docs.hskchain.net (chain rebranded "HSK Chain"). Old HashKey Chain URLs still work in places.

## 1. Chain basics
- Mainnet chain ID 177 (0xb1), RPC https://mainnet.hsk.xyz, explorer https://hsk.blockscout.com. Testnet chain ID 133 (0x85), RPC https://testnet.hsk.xyz, explorer https://testnet-explorer.hskchain.net (older alias testnet-explorer.hsk.xyz). Gas token HSK. Source: https://docs.hskchain.net/docs/Build-on-HashKey-Chain/network-info
- eth_chainId against both RPCs returned 0xb1 and 0x85 (I called them live).
- OP Stack: yes. L2 predeploys at standard 0x4200...; EAS at 0x4200000000000000000000000000000000000021 and SchemaRegistry ...0020 on both nets. Source: https://docs.hskchain.net/docs/Build-on-HashKey-Chain/Contract-Addresses
- Runs op-reth + op-node, L1 = Ethereum (Sepolia for testnet). Source: https://docs.hskchain.net/docs/Build-on-HashKey-Chain/RPC-Node-Provider
- Block time 2s: I measured blocks 30763000 -> 30763915 over 1830s on mainnet RPC. Flashblocks (~200ms preconfirmations) WS: wss://testnet-flashblocks.hsk.xyz/ws (testnet only listed). Source: https://docs.hskchain.net/docs/Build-on-HashKey-Chain/Flashblocks
- Blockscout GraphQL: https://hashkey.blockscout.com/graphiql (mainnet), https://testnet-explorer.hsk.xyz/graphiql. Source: https://basalt-moth-1c8.notion.site/b1e7048af4478234beaf01c968eeecd9
- Testnet bridge: https://testnet-bridge.hashkeychain.net/ (Sepolia WETH -> testnet HSK). Source: https://docs.hskchain.net/docs/Build-on-HashKey-Chain/Tools/Faucet

## 2. Token contracts
Mainnet (https://docs.hskchain.net/docs/Build-on-HashKey-Chain/Token-Contracts):
- WHSK 0xB210D2120d57b758EE163cFfb43e73728c471Cf1
- WETH 0xefd4bC9afD210517803f293ABABd701CaeeCdfd0 (OptimismMintableERC20)
- USDT 0xf1b50ed67a9e2cc94ad3c477779e2d4cbfff9029 (OptimismMintableERC20, 6 dec, Permit2 per HSP)
- WBTC 0x6119ca49a79f5825c8b345f8d7ac36b272565b14
- USDC (bridged) 0x054ed45810DbBAb8B27668922D110669c9D88D0a (6 dec, EIP-3009 per HSP)
- HSK on Ethereum L1: 0xE7C6BF469e97eEB0bFB74C8dbFF5BD47D4C1C98a
- The doc page lists NO testnet token table. Testnet tokens from HSP onboarding (https://hashkey-merchant.github.io/en/index.html#/onboarding):
  - hashkey-testnet 133 USDC 0x8FE3cB719Ee4410E236Cd6b72ab1fCDC06eF53c6 (EIP-3009)
  - hashkey-testnet 133 USDT 0x372325443233fEbaC1F6998aC750276468c83CC6 (Permit2)

## 3. HSKSwap and DEXes
- HSKSwap exists on mainnet: app https://app.hskswap.com, described as "flagship DEX" and "core liquidity hub" (https://hskchain.net/solutions, https://x.com/HSKChain/status/2044706005116915983). Integrates HabitTrade Stove Protocol for tokenized US stocks (https://www.binance.com/en/square/post/313059660211665).
- Uniswap V3 fork: the third-party agent repo uses HSKSwap "QuoterV2, SwapRouter02, V3 factory, position manager" (https://github.com/GETOfinance/Clodds-HSK). SDK: npm @hskswap/sdk-core 1.0.3, a Uniswap sdk-core rename, 0 dependents, published ~10 months ago (https://www.npmjs.com/package/@hskswap/sdk-core). I could NOT find router/factory/quoter addresses in the official docs: UNVERIFIED. Read them from the Clodds-HSK repo config or app.hskswap.com. No official docs site found: UNVERIFIED.
- Testnet HSKSwap: UNVERIFIED (nothing found).
- Liquidity reality (very thin):
  - DefiLlama chain TVL for HSK Chain = about $1.2k (API https://api.llama.fi/v2/chains, chainId 177). HSKSwap is NOT listed as a DefiLlama protocol; HSK Chain DEXs listed: DODO AMM (~$497), HyperInDex (~$718). Total chain TVL is basically CEX deposits and hskhodlium LST (~$179k).
  - GeckoTerminal network "hashkey" (https://api.geckoterminal.com/api/v2/networks/hashkey/dexes) lists only HyperIndex and WoofSwap, no HSKSwap. Largest WHSK pools: HASHOO/WHSK $1.5k, WETH/WHSK $155 (24h vol ~$2), USDT/WHSK $81 (WoofSwap) and $73 (HyperIndex). Verdict: do not rely on on-chain swaps for real price discovery or sizeable trades; use oracles, mock the swap path.
  - DexScreener search returned 0 HSK pairs (https://api.dexscreener.com/latest/dex/search?q=hashkey).
- Other DEXes: HyperIndex, WoofSwap, DODO (above).

## 4. Oracles and data (https://docs.hskchain.net/docs/Build-on-HashKey-Chain/Tools/Oracle)
- APRO (push, Chainlink-style latestRoundData):
  - Mainnet: BTC/USD 0x204ED500ab56A2E19B051561258E3A45c850360F (0.5%/1h); HSK/USD 0x86CE42c1b714149Dc3A7b17169EF67b5F78A224b (0.5%/1h); USDT/USD 0x823d7f90f7A3498DB6595886b6B5dC95E6B0B7f3 (0.1%/24h); USDC/USD 0x244Ce344df8837c9d938867E2Ffbf0E4B0169B56 (0.1%/24h)
  - Testnet: BTC/USD 0x64697A6Abb508079687465FA9EF99D2Da955D791; USDT/USD 0xC45D520D18A465Ec23eE99A58Dc4cB96b357E744; USDC/USD 0xCdB10dC9dB30B6ef2a63aB4460263655808fAE27 (no HSK/USD on testnet)
  - Docs https://docs.apro.com/en/data-push/getting-started; announcement https://x.com/HSKChain/status/1967770417633841493
- Supra pull oracle: mainnet pull 0x16f70cAD28dd621b0072B5A8a8c392970E87C3dD, storage 0x58e158c74DF7Ad6396C0dcbadc4878faC9e93d57; testnet pull 0x443A0f4Da5d2fdC47de3eeD45Af41d399F0E5702, storage 0x6Cd59830AAD978446e6cc7f6cc173aF7656Fb917. Pair IDs are Supra's global indexes (BTC/USD = 0). Docs https://docs.supra.com/oracles/data-feeds/pull-oracle
- Chainlink Streams verifier proxy: mainnet 0x3278e7a582B94d82487d4B99b31A511CbAe2Cd54, testnet 0xE02A72Be64DA496797821f1c4BB500851C286C6c. This is Streams (pull, needs Data Streams API credentials), NOT classic Data Feeds. No classic Chainlink Data Feeds listed: UNVERIFIED.
- Chainlink CCIP is live on mainnet: router 0xf2Fd62c083F3BF324e99ce157D1a42d7EbA77f1d, chain selector 7613811247471741961, RMN 0x59F168858472c5ECC217588678F6c378951Bd524, LINK 0x71052BAe71C25C78E37fD12E5ff1101A71d9018F, fee tokens LINK/WHSK/native HSK; outbound lanes to Arbitrum, Base, BNB, Ethereum, OP; supported tokens LINK, USDT, WHSK. CCIP 2.0.0. Source: https://docs.chain.link/ccip/directory/mainnet/chain/ethereum-mainnet-hashkey-1 . Testnet CCIP: UNVERIFIED.
- Pyth and RedStone: nothing found for HSK Chain in docs or search: UNVERIFIED (assume absent). NexaOracle is HashKey's own oracle service (https://basalt-moth-1c8.notion.site/2947048af44783189b77814ee6655bb9).

## 5. HashFans one-pager and recommended products
- https://hashfans.io/dev-onepager contains: network table, run-your-own-node guides, "Build & Explore" (explorer guide, RPC and APIs), and "Institutional Solutions": HashKey CaaS, HIP, HSP, NexaID (Notion: https://basalt-moth-1c8.notion.site/2947048af44783189b77814ee6655bb9). The page does NOT contain a list titled "officially recommended products and frameworks".
- The only source of the phrase is the DoraHacks brief (the March 2026 Horizon edition): "Using officially recommended products and frameworks will earn extra points. For the PayFi track, please use HSP (you can find the user manual in the top navigation bar of https://hashfans.io/)". Tracks DeFi, AI, PayFi, ZKID. Source: https://dorahacks.io/build/42114/milestones . The Nov 2026 edition brief: UNVERIFIED (not retrieved).
- The explicit list is UNVERIFIED. Best inference: HSP (esp. PayFi), HSKSwap, HashKey CaaS/HIP/NexaID, APRO/Supra/Chainlink oracles, EAS predeploy, Safe, Blockscout. Confirm in the hackathon DoraHacks page or Telegram.
- HSP Developer Manual: hashfans.io top-nav link not visible in scraped HTML (JS nav). Docs mirror: https://hashfans.io/docs and the HSP merchant docs below. Nav link URL: UNVERIFIED.
- Current hackathon on https://hashfans.io/hackathons: "Global Web3 Hackathon Korea", Nov 20 - Dec 3, 2026, demo day Dec 5 Seoul, tracks AI/Agent/DeFi/RWA, prize TBA.

## 6. HSP API (https://hashkey-merchant.github.io/en/index.html#/)
- Product: merchant crypto payment gateway (stablecoin checkout). Hosts: QA/testnet https://merchant-qa.hashkeymerchant.com ; staging (mainnet tokens) https://merchant-stg.hashkeymerchant.com ; production https://hsp.hashkey.com ; base path /api/v1. Source: .../#/api-reference
- Merchant endpoints (all HMAC): POST /merchant/orders (one-time), POST /merchant/orders/reusable (multi-pay), GET /merchant/payments (by cart_mandate_id | payment_request_id | flow_id), GET /merchant/payments/reusable (paged; by cart_mandate_id | flow_id | request_id). Payer-side (browser, EIP-712): /api/v1/payment/pay-mandate (submit), /payment/flow/:id (status). Checkout URL returned as payment_url (pay.hashkey.com/flow/...). There is no public "mandates" CRUD endpoint, no refund endpoint, no agent endpoint in the docs.
- Auth: two layers. (1) HMAC-SHA256 headers X-App-Key, X-Signature, X-Timestamp (+-300s), X-Nonce over "METHOD\nPATH\nQUERY\nsha256(canonicalJSON body)\nts\nnonce" using app_secret. (2) merchant_authorization = ES256K (secp256k1) JWT, aud "HashkeyMerchant", claim cart_hash = sha256(canonical JSON of cart contents). Source: .../#/authentication
- Onboarding is manual: send org info + public key to HSP ops, get an email invite, then create an app in the console for app_key/app_secret. Source: .../#/onboarding . Risk for a hackathon: need credentials ahead of time; no self-serve sandbox found: UNVERIFIED.
- Webhooks: per-app HTTPS webhook_url; X-Signature "t=<unix>,v1=<hmac>" over "ts.rawBody"; fires on payment-included, payment-safe, payment-finalized, payment-failed; 2xx within 10s; retries at 1m/5m/15m/1h/6h/24h. Source: .../#/webhook
- Chains: mainnet Ethereum, HashKey Chain, Base, Arbitrum, BSC; testnet Sepolia, HSK testnet, Base Sepolia, Arbitrum Sepolia, BSC testnet; tokens USDC, USDT, HSK. Table of contracts and protocol per token in onboarding page. Changelog: v2.3.0 2026-10-16 added Base/Arbitrum/BSC mainnet. Source: .../#/appendix
- Model: Cart Mandate (merchant-signed payment intent) and Payment Mandate (user wallet-signed authorization) explicitly "aligned with AP2 Verifiable Digital Credentials" (https://ap2-protocol.org/specification/). Payment method is x402: supported_methods "https://www.x402.org/", x402Version 2, with network, chain_id, contract_address, pay_to, coin. Settlement protocols per payment: eip3009 (USDC, gasless transferWithAuthorization) or permit2 (USDT, HSK). HSK Chain page confirms HSP is "core contributor to Google AP2 and explorer of ERC-8004" (https://hskchain.net/solutions).
- A2A: HSP docs have no agent-to-agent API. Flow is merchant creates order -> human/agent opens payment_url and signs. A2A would need to be built on top (agent acts as merchant and payer). A hackathon project "AgentSettle (HSP, x402)" on A2A settlement exists (https://www.youtube.com/watch?v=EBvIWylq_n8), so it is an accepted pattern.

## 7. Faucets
- https://faucet.hsk.xyz/ redirects to https://faucet.hskchain.net/faucet: live, 1 HSK per address per 24h, Google captcha, EOAs only (contracts unsupported). Docs: https://docs.hskchain.net/docs/Build-on-HashKey-Chain/Tools/Faucet
- HSP QA USDC: the API reference example and the QA examples use Sepolia USDC 0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238 (chain 11155111). HSK testnet USDC 0x8FE3cB719Ee4410E236Cd6b72ab1fCDC06eF53c6 is also registered, so both work. Neither faucet for those tokens was found: how to mint test USDC is UNVERIFIED (0x1c7D... may not be Circle's Sepolia USDC; check minting/faucet with the HSP team).

## 8. Rate limits, indexers
- Public RPC rate limits: no published numbers (UNVERIFIED). Batch JSON-RPC works (2-call batch ok). Docs push self-hosting for load. Use own node or a provider for heavy polling.
- Goldsky supports HashKey (chain 177): https://docs.goldsky.com/chains/hashkey (subgraphs, Mirror, Edge). Free-tier limits: UNVERIFIED.
- The Graph: docs claim network id "hashkeychain" with hosted-service commands (hosted service is deprecated, so treat as stale). Source: https://docs.hskchain.net/docs/Build-on-HashKey-Chain/Tools/Subgraph
- Blockscout GraphQL/REST is free indexer-lite option (links in section 1).
- Faucet and EAS: EAS predeploy lets you do on-chain attestations with no deployment.

## Open questions
- Official recommended-products list and HSP Developer Manual URL (hashfans.io nav) for the current (Nov/Dec) hackathon.
- HSKSwap router/factory/quoter addresses and testnet deployment.
- How to obtain HSP merchant credentials and test USDC quickly.

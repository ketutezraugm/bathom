# HSP MCP spike

**What runs:** `client.ts` (Streamable HTTP, SSE fallback, dumps `schemas.json`), `pay.ts <usd> <pay_to>` (config -> create_order -> prepare -> policy -> balance -> viem signTypedData -> finalize -> journal -> submit -> poll 15 s up to 10 min), `resume.ts` (re-polls from `journal.json`, never recreates an order). Policy: `MAX_USD_PER_PAYMENT`, `ALLOWED_PAYEES`. Quote-expiry/30043 re-prepares up to 3 times. Typechecks clean at runtime; tool argument shapes beyond your doc are untested. `get_chain_config` response shape is assumed (`networks[].tokens[]`), so verify against `schemas.json` and a live reply on first run.

**403 evidence (2026-11-28):**
- `curl -i https://mcp-qa.hashkeymerchant.com/health` -> `HTTP/1.1 403 Forbidden`, `Server: cloudflare`, HTML "Attention Required! | Cloudflare" page (CF-RAY a61a4265f85fca4b-SIN).
- SDK Streamable HTTP POST -> 403 (Cloudflare HTML), SSE fallback -> `Non-200 status code (403)`. Both exit 1 with one-line "FAILED CLEANLY"; no journal or order created. It is an IP block, not a transport problem.

**SDK:** `@modelcontextprotocol/sdk` 1.32.2, viem 2.58.8.

**Findings**
- Payer must be an OKX Agentic Wallet: **unverified**. No official doc found. Third-party hackathon repo https://github.com/swiftbotlabs/hsk-meter reports 14 real QA payments signed with the payer's own key via EIP-3009, with HSP's relayer paying gas (strong hint any EOA works for USDC; not official).
- Minimum payment amount: **unverified**, nothing found.
- Same repo says the QA server is allowlisted by IP, offers testnets only, and `query_payment` stops answering 15-40 min after payment (so poll promptly). Third-party claims, unverified.

**Open questions for HSP team**
1. Allowlist our IP (give the egress IP).
2. Any EOA OK as payer? Any minimum/maximum USD amount?
3. Exact `get_chain_config` shape, and `finalize_payment` return field names.
4. Is `query_payment` retention limited? Is Permit2 approval needed for HSK/USDT on testnet?

**Run once allowlisted**
```
cd spikes/hsp-mcp && cp .env.example .env   # fill AGENT_PRIVATE_KEY, ALLOWED_PAYEES, RPC_URL, CHAIN_ID
node --env-file=.env node_modules/tsx/dist/cli.mjs client.ts && node --env-file=.env node_modules/tsx/dist/cli.mjs pay.ts 1 <pay_to>
```
(or `npx tsx --env-file=.env pay.ts 1 <pay_to>`)

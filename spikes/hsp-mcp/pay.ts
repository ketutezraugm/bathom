// usage: tsx pay.ts <usd_amount> <pay_to>
import { createPublicClient, erc20Abi, http, type Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { connect, call, describe } from "./client.ts";

const MERCHANT = "Bathom";
const JOURNAL = "journal.json";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Stands in for human approval at signing time.
export function checkPolicy(p: { amountUsd: number; payTo: string; cartHash: string }) {
  const max = Number(process.env.MAX_USD_PER_PAYMENT ?? 5);
  const allow = (process.env.ALLOWED_PAYEES ?? "").toLowerCase().split(",").filter(Boolean);
  if (p.amountUsd > max) throw new Error(`policy: ${p.amountUsd} USD > max ${max}`);
  if (!allow.includes(p.payTo.toLowerCase())) throw new Error(`policy: payee ${p.payTo} not allowlisted`);
}

function journal(patch: object) {
  const cur = existsSync(JOURNAL) ? JSON.parse(readFileSync(JOURNAL, "utf8")) : {};
  writeFileSync(JOURNAL, JSON.stringify({ ...cur, ...patch, updated: new Date().toISOString() }, null, 2));
}

const PENDING = new Set(["payment-submitted", "payment-verified", "payment-processing", "payment-included", "payment-timeout"]);

export async function poll(c: any, ids: { flow_id?: string; payment_request_id?: string }) {
  const start = Date.now();
  while (Date.now() - start < 10 * 60_000) {
    const q = await call(c, "query_payment", { ...ids, expected_merchant_name: MERCHANT });
    const st = q?.status ?? q?.payment?.status;
    console.log("status:", st, "attribution_verified:", q?.attribution_verified);
    if (!PENDING.has(st)) {
      if (q?.attribution_verified !== true) console.warn("WARNING attribution_verified is not true");
      console.log(st === "payment-failed" ? `FAILED: ${q?.status_reason}` : `tx: ${q?.payment?.tx_signature}`);
      return q;
    }
    await sleep(15_000);
  }
  console.log("Pending confirmation. ids kept in", JOURNAL);
}

async function checkBalance(prep: any, payer: Hex) {
  const token = process.env.TOKEN_ADDRESS as Hex | undefined;
  const rpc = process.env.RPC_URL;
  if (!token || !rpc) { console.warn("balance check SKIPPED (TOKEN_ADDRESS/RPC_URL unset)"); return; }
  const bal = await createPublicClient({ transport: http(rpc) }).readContract({ address: token, abi: erc20Abi, functionName: "balanceOf", args: [payer] });
  if (bal < BigInt(prep.token_total_raw)) throw new Error(`insufficient balance ${bal} < ${prep.token_total_raw}`);
}

// prepare -> policy -> balance -> sign -> finalize -> journal -> submit. Re-prepares on expired quote / 30043.
async function payFlow(c: any, flow_id: string, account: any, protocol: string, usd: number) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const prep = await call(c, "prepare_payment", { flow_id, payer: account.address, protocol });
    checkPolicy({ amountUsd: usd, payTo: prep.pay_to, cartHash: prep.cart_hash });
    await checkBalance(prep, account.address);
    journal({ flow_id, payment_request_id: prep.payment_request_id, stage: "prepared" });
    const { domain, types, primaryType, message } = prep.eip712;
    const signature = await account.signTypedData({ domain, types, primaryType, message });
    try {
      const fin = await call(c, "finalize_payment", {
        signature, payment_payload: prep.payment_payload,
        payment_mandate_contents: prep.payment_mandate_contents, cart_hash: prep.cart_hash,
      });
      journal({ stage: "submitting" }); // before submit, so a crash can resume
      await call(c, "submit_payment", { payment_mandate_json: fin.payment_mandate_json ?? fin });
      journal({ stage: "submitted" });
      return;
    } catch (e: any) {
      if (/30043|expire/i.test(String(e.message))) { console.log("quote expired, re-preparing"); continue; }
      throw e;
    }
  }
  throw new Error("quote kept expiring");
}

async function main() {
  const [amt, payTo] = process.argv.slice(2);
  const usd = Number(amt);
  if (!usd || !payTo) throw new Error("usage: tsx pay.ts <usd_amount> <pay_to>");
  const pk = process.env.AGENT_PRIVATE_KEY as Hex;
  if (!pk) throw new Error("AGENT_PRIVATE_KEY not set");
  const account = privateKeyToAccount(pk);
  const c = await connect();
  const cfg = await call(c, "get_chain_config", {});
  // Assumed shape (unverified until live): networks[].tokens[] or top-level tokens[]. CHAIN_ID env selects network.
  const nets: any[] = cfg.networks ?? [];
  const net = nets.find((n) => !process.env.CHAIN_ID || String(n.chain_id) === process.env.CHAIN_ID) ?? nets[0];
  const tok = (net?.tokens ?? cfg.tokens ?? []).find((t: any) => t.payment_protocol === "eip3009");
  if (!net || !tok) throw new Error("no eip3009 token in chain config");
  process.env.TOKEN_ADDRESS ??= tok.address;
  const id = `bathom-spike-${Date.now()}`;
  const value = String(amt);
  const order = await call(c, "create_order", {
    merchant_name: MERCHANT, pay_to: payTo,
    cart_mandate: { contents: {
      id, cart_expiry: new Date(Date.now() + 30 * 60_000).toISOString(),
      payment_request: {
        method_data: [{ supported_methods: "https://www.x402.org/", data: {
          x402Version: 2, network: net.network ?? net.name, chain_id: net.chain_id,
          contract_address: tok.address, coin: tok.symbol ?? tok.coin } }],
        details: { id, total: { label: "Total", amount: { currency: "USD", value } } },
      } } },
  });
  journal({ flow_id: order.flow_id, payment_request_id: order.payment_request_id, stage: "ordered", usd, payTo });
  await payFlow(c, order.flow_id, account, tok.payment_protocol, usd);
  await poll(c, { flow_id: order.flow_id });
  await c.close();
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error("FAILED CLEANLY:", describe(e)); process.exit(1); });
}

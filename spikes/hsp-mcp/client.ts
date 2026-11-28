import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const MCP_URL = process.env.MCP_URL ?? "https://mcp-qa.hashkeymerchant.com/";

export function describe(e: any) {
  const body = String(e?.message ?? e).slice(0, 300).replace(/\s+/g, " ");
  return `code=${e?.code ?? "?"} ${body}`;
}

export async function connect(): Promise<Client> {
  const mk = () => new Client({ name: "hsp-agent-spike", version: "0.0.1" });
  try {
    const c = mk();
    await c.connect(new StreamableHTTPClientTransport(new URL(MCP_URL)));
    return c;
  } catch (e) {
    console.error("streamable HTTP failed:", describe(e), "-> trying SSE fallback");
    const c = mk();
    await c.connect(new SSEClientTransport(new URL(MCP_URL)));
    return c;
  }
}

// Calls a tool, returns parsed JSON from the first text block; throws on isError.
export async function call(c: Client, name: string, args: Record<string, unknown>): Promise<any> {
  const r: any = await c.callTool({ name, arguments: args });
  const text = r.content?.find((x: any) => x.type === "text")?.text ?? "";
  if (r.isError) throw new Error(`${name}: ${text}`);
  try { return JSON.parse(text); } catch { return text; }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const c = await connect();
    const { tools } = await c.listTools();
    writeFileSync("schemas.json", JSON.stringify(tools, null, 2));
    console.log("tools:", tools.map((t) => t.name).join(", "), "-> schemas.json");
    await c.close();
  } catch (e) {
    console.error("FAILED CLEANLY:", describe(e));
    process.exit(1);
  }
}

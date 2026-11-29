import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import type { z } from 'zod';

export const HSP_MCP_URL = 'https://mcp-qa.hashkeymerchant.com/';

/** The server answered 403 (Cloudflare IP block): this egress IP is not allowlisted. */
export class HspBlocked extends Error {}
/** A tool replied isError; `code` is the numeric code in its JSON body, e.g. 30043 for an expired quote. */
export class HspToolError extends Error {
  constructor(
    readonly tool: string,
    readonly code: number | undefined,
    text: string,
  ) {
    super(`${tool}: ${text}`);
  }
}

export interface HspClient {
  callTool<T>(name: string, args: Record<string, unknown>, schema: z.ZodType<T>): Promise<T>;
  close(): Promise<void>;
}

const isBlocked = (e: unknown) =>
  /\b403\b|cloudflare/i.test(String((e as { code?: unknown }).code ?? '') + String(e));
const blocked = (url: string, e: unknown) =>
  new HspBlocked(`403 from ${url}: not allowlisted`, { cause: e });

async function open(url: string): Promise<Client> {
  const mk = () => new Client({ name: 'bathom-pay-agent', version: '0.0.1' });
  try {
    const c = mk();
    await c.connect(new StreamableHTTPClientTransport(new URL(url)));
    return c;
  } catch (e) {
    if (isBlocked(e)) throw blocked(url, e);
  }
  try {
    const c = mk();
    await c.connect(new SSEClientTransport(new URL(url)));
    return c;
  } catch (e) {
    if (isBlocked(e)) throw blocked(url, e);
    throw new Error(`HSP connect failed (Streamable HTTP and SSE): ${String(e)}`, { cause: e });
  }
}

export async function connectHsp(url = process.env.HSP_MCP_URL ?? HSP_MCP_URL): Promise<HspClient> {
  const c = await open(url);
  return {
    async callTool(name, args, schema) {
      const r = (await c.callTool({ name, arguments: args })) as {
        isError?: boolean;
        content?: { type: string; text?: string }[];
      };
      const text = r.content?.find((x) => x.type === 'text')?.text ?? '';
      if (r.isError) {
        let code: number | undefined;
        try {
          code = Number(JSON.parse(text).code) || undefined;
        } catch {
          code = Number(/\b\d{5}\b/.exec(text)?.[0]) || undefined;
        }
        throw new HspToolError(name, code, text);
      }
      let body: unknown = text;
      try {
        body = JSON.parse(text);
      } catch {
        // plain-text reply: let the schema decide
      }
      return schema.parse(body);
    },
    close: () => c.close(),
  };
}

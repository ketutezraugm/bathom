import { createServer, type IncomingMessage, type Server as HttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { HSP_TOKEN } from '../../src/hsp/types';

export const TOOLS = [
  'get_chain_config',
  'create_order',
  'prepare_payment',
  'finalize_payment',
  'submit_payment',
  'query_payment',
  'placeholder_tool_7', // unverified: the real names arrive with schemas.json
  'placeholder_tool_8', // unverified
] as const;

/** Return from a handler to make the tool reply isError with a JSON `{code, message}` body. */
export const mockError = (code: number, message: string) => ({ __error: { code, message } });
type Handler = (args: Record<string, unknown>, n: number) => unknown;

/** A prepare_payment reply whose typed data is EIP-3009 for `payer` -> `payTo`; tests tamper with a copy. */
export const prepareReply = (payTo: string, payer: string) => ({
  payment_request_id: 'pr-1',
  pay_to: payTo,
  cart_hash: '0xcart',
  token_total_raw: '1000000',
  eip712: {
    domain: {
      name: 'Mock USD',
      version: '1',
      chainId: HSP_TOKEN.chainId,
      verifyingContract: HSP_TOKEN.address,
    } as Record<string, unknown>,
    types: {
      TransferWithAuthorization: [
        { name: 'from', type: 'address' },
        { name: 'to', type: 'address' },
        { name: 'value', type: 'uint256' },
      ],
    },
    primaryType: 'TransferWithAuthorization',
    message: { from: payer, to: payTo, value: '1000000' } as Record<string, unknown>,
  },
  payment_payload: { p: 1 },
  payment_mandate_contents: { m: 1 },
});

export interface MockHsp {
  url: string;
  /** Every tool call in order. */
  calls: { name: string; args: Record<string, unknown> }[];
  /** Override a tool per test; `n` is how many times that tool has been called (1-based). Returning undefined uses the default. */
  handlers: Partial<Record<string, Handler>>;
  count(name: string): number;
  close(): Promise<void>;
}

export async function startMockHsp(payTo: string): Promise<MockHsp> {
  const calls: MockHsp['calls'] = [];
  const handlers: MockHsp['handlers'] = {};
  const defaults: Record<string, Handler> = {
    // The live QA reply shape (12-02): tokens sit beside networks, each naming its chain.
    get_chain_config: () => ({
      networks: [
        { chain_id: 133, name: 'hashkey-testnet' },
        { chain_id: HSP_TOKEN.chainId, name: 'sepolia' },
      ],
      tokens: [
        {
          address: '0x8FE3cB719Ee4410E236Cd6b72ab1fCDC06eF53c6',
          chain_id: 133,
          decimals: 6,
          symbol: 'USDC',
          payment_protocol: 'eip3009',
        },
        {
          address: '0x56dc763551F106c9EA80CCA0521f7a7Bca79eC9E',
          chain_id: HSP_TOKEN.chainId,
          decimals: 6,
          symbol: 'USDC1',
          payment_protocol: 'eip3009',
        },
        {
          address: HSP_TOKEN.address,
          chain_id: HSP_TOKEN.chainId,
          decimals: 6,
          symbol: 'USDC',
          payment_protocol: 'eip3009',
        },
      ],
    }),
    create_order: () => ({ flow_id: 'flow-1', payment_request_id: 'pr-1' }),
    prepare_payment: (args) => prepareReply(payTo, String(args.payer)),
    finalize_payment: () => ({ payment_mandate_json: '{"mandate":1}' }),
    submit_payment: () => ({ ok: true }),
    query_payment: () => ({
      status: 'payment-safe',
      attribution_verified: true,
      payment: { tx_signature: '0xabc' },
    }),
  };

  const handle = (name: string, args: Record<string, unknown>) => {
    calls.push({ name, args });
    const n = calls.filter((c) => c.name === name).length;
    const out = handlers[name]?.(args, n) ?? defaults[name]?.(args, n) ?? { ok: true };
    const err = (out as { __error?: unknown } | null)?.__error;
    return {
      content: [{ type: 'text' as const, text: JSON.stringify(err ?? out) }],
      isError: err !== undefined,
    };
  };

  const http: HttpServer = createServer(async (req: IncomingMessage, res) => {
    const server = new Server(
      { name: 'hsp-mock', version: '0.0.0' },
      { capabilities: { tools: {} } },
    );
    server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: TOOLS.map((name) => ({
        name,
        inputSchema: { type: 'object' as const, properties: {} },
      })),
    }));
    server.setRequestHandler(CallToolRequestSchema, async (r) =>
      handle(r.params.name, (r.params.arguments ?? {}) as Record<string, unknown>),
    );
    const transport = new StreamableHTTPServerTransport({ enableJsonResponse: true }); // stateless
    res.on('close', () => void transport.close());
    await server.connect(transport);
    let body = '';
    for await (const chunk of req) body += chunk;
    await transport.handleRequest(req, res, body ? JSON.parse(body) : undefined);
  });
  await new Promise<void>((r) => http.listen(0, '127.0.0.1', r));
  return {
    url: `http://127.0.0.1:${(http.address() as AddressInfo).port}/`,
    calls,
    handlers,
    count: (name) => calls.filter((c) => c.name === name).length,
    close: () => new Promise<void>((r) => http.close(() => r())),
  };
}

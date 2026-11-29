import { createPublicClient, fallback, http, type PublicClient } from 'viem';
import { z } from 'zod';
import { hashkey } from '../chains';
import { EnvSchema } from '../schemas/env';

// RPC_URL defaults to the public chain RPC; an empty RPC_URL_FALLBACK means primary only.
const RpcEnv = z.object({
  RPC_URL: EnvSchema.shape.RPC_URL.default(hashkey.rpcUrls.default.http[0]),
  RPC_URL_FALLBACK: EnvSchema.shape.RPC_URL_FALLBACK.or(z.literal('')).optional(),
});

/** The primary RPC URL: `RPC_URL`, or the public chain RPC when unset. */
export const rpcUrl = (): string => RpcEnv.parse(process.env).RPC_URL;

let requests = 0;
/** Total JSON-RPC HTTP requests this process has sent; log it per block or per run. */
export const requestCount = (): number => requests;

let client: PublicClient | undefined;

export function getClient(): PublicClient {
  if (client) return client;
  const env = RpcEnv.parse(process.env);
  // viem retries with exponential backoff: 200 ms, 400 ms, 800 ms.
  const transport = (url: string) =>
    http(url, {
      retryCount: 3,
      retryDelay: 200,
      timeout: 15_000,
      onFetchRequest: () => void requests++,
    });
  const urls = [env.RPC_URL, ...(env.RPC_URL_FALLBACK ? [env.RPC_URL_FALLBACK] : [])];
  client = createPublicClient({
    chain: hashkey,
    transport: fallback(urls.map(transport)),
  });
  return client;
}

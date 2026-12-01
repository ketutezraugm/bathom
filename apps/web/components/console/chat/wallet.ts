import { hashkey } from '@bathom/shared';
import { createWalletClient, custom, type EIP1193Provider } from 'viem';

// Browser wallet only (EIP-1193); keys never reach the server.
export async function connect() {
  const ethereum = (window as unknown as { ethereum?: EIP1193Provider }).ethereum;
  if (!ethereum) throw new Error('No browser wallet found.');
  const client = createWalletClient({ chain: hashkey, transport: custom(ethereum) });
  const [account] = await client.requestAddresses();
  if (!account) throw new Error('Wallet returned no account.');
  return { client, account };
}

export const txUrl = (hash: string) => `${hashkey.blockExplorers.default.url}/tx/${hash}`;

export const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

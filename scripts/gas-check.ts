import { EnvSchema, getClient, hashkey } from '@bathom/shared';
import { formatEther, type Address } from 'viem';
import { z } from 'zod';

// Usage: tsx scripts/gas-check.ts <payerAddress>   (operator comes from OPERATOR_ADDRESS)
const MIN_DAYS = 7;
const DAY_MS = 86_400_000;
const Page = z.object({
  items: z.array(
    z.object({
      timestamp: z.string(),
      from: z.object({ hash: z.string() }),
      fee: z.object({ value: z.string() }),
    }),
  ),
});

/** HSK spent on gas by `address` in the last 24 h, from Blockscout's newest 50 transactions. */
async function spent24h(address: Address): Promise<bigint> {
  const res = await fetch(
    `${hashkey.blockExplorers.default.url}/api/v2/addresses/${address}/transactions`,
  );
  if (!res.ok) throw new Error(`blockscout ${res.status} for ${address}`);
  const { items } = Page.parse(await res.json());
  const since = Date.now() - DAY_MS;
  return items
    .filter(
      (t) =>
        t.from.hash.toLowerCase() === address.toLowerCase() && Date.parse(t.timestamp) >= since,
    )
    .reduce((sum, t) => sum + BigInt(t.fee.value), 0n);
}

const wallets: [string, Address][] = [
  ['operator', EnvSchema.shape.OPERATOR_ADDRESS.parse(process.env.OPERATOR_ADDRESS)],
  ['payer', EnvSchema.shape.OPERATOR_ADDRESS.parse(process.argv[2])],
];

let low = false;
for (const [name, address] of wallets) {
  const balance = await getClient().getBalance({ address });
  const spent = await spent24h(address);
  const days =
    balance === 0n ? 0 : spent === 0n ? Infinity : Number((balance * 100n) / spent) / 100;
  console.log(
    `${name} ${address}: ${formatEther(balance)} HSK, ${formatEther(spent)} HSK/24h, ${days === Infinity ? 'no spend' : `${days.toFixed(1)} days left`}`,
  );
  if (days < MIN_DAYS) {
    low = true;
    console.log(`ALERT: ${name} has under ${MIN_DAYS} days of gas`);
  }
}
process.exit(low ? 1 : 0);

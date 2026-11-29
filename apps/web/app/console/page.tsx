import { getClient, MandateSchema, type Mandate } from '@bathom/shared';
import type { Address } from 'viem';
import Chat from '../../components/console/chat/Chat';
import vaultAbi from '../../../../packages/shared/src/abi/BathomVault.json';

export const dynamic = 'force-dynamic';

async function readMandate(vault: Address): Promise<Mandate | null> {
  try {
    const outputs = vaultAbi.find((e) => e.name === 'mandate')?.outputs ?? [];
    const values = (await getClient().readContract({
      address: vault,
      abi: vaultAbi,
      functionName: 'mandate',
    })) as readonly unknown[];
    return MandateSchema.parse(Object.fromEntries(outputs.map((o, i) => [o.name, values[i]])));
  } catch {
    return null; // the card then disables the owner-sign button instead of guessing a base mandate
  }
}

export default async function Console() {
  const vault = (process.env.VAULT_ADDRESS || null) as Address | null;
  const mandate = vault ? await readMandate(vault) : null;
  return (
    <main>
      <h1>Console</h1>
      <Chat mandate={mandate} vault={vault} />
    </main>
  );
}

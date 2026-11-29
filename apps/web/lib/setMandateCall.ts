import { MandateSchema, type Mandate } from '@bathom/shared';
import { encodeFunctionData, type Address, type Hex } from 'viem';
import vaultAbi from '../../../packages/shared/src/abi/BathomVault.json';

// Parsing first keeps a mandate above the hard ceilings from ever reaching the wallet.
export function buildSetMandateCall(vault: Address, m: Mandate): { to: Address; data: Hex } {
  const mandate = MandateSchema.parse(m);
  return {
    to: vault,
    data: encodeFunctionData({ abi: vaultAbi, functionName: 'setMandate', args: [mandate] }),
  };
}

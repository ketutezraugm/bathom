import { DEFAULT_MANDATE } from '@bathom/shared';
import { decodeFunctionData } from 'viem';
import { describe, expect, it } from 'vitest';
import vaultAbi from '../../../packages/shared/src/abi/BathomVault.json';
import { widthDiffCopy } from '../components/console/chat/diff';
import { buildSetMandateCall } from '../lib/setMandateCall';

const vault = '0x1111111111111111111111111111111111111111';

describe('widthDiffCopy', () => {
  it('renders the PRD example: ±3% against an 800-tick limit', () => {
    expect(widthDiffCopy(400, 600, 800)).toBe('Widening to ±3% would use 75% of your width limit');
  });
  it('says Narrowing when the band shrinks', () => {
    expect(widthDiffCopy(600, 200, 800)).toBe('Narrowing to ±1% would use 25% of your width limit');
  });
});

describe('buildSetMandateCall', () => {
  it('encodes setMandate and decodes back equal', () => {
    const m = { ...DEFAULT_MANDATE, maxWidthTicks: 600 };
    const call = buildSetMandateCall(vault, m);
    expect(call.to).toBe(vault);
    const { functionName, args } = decodeFunctionData({ abi: vaultAbi, data: call.data });
    expect(functionName).toBe('setMandate');
    expect(args?.[0]).toEqual(m);
  });
  it('throws above the hard ceilings before encoding', () => {
    expect(() => buildSetMandateCall(vault, { ...DEFAULT_MANDATE, maxWidthTicks: 1001 })).toThrow();
  });
});

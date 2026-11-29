import { amountsForLiquidity, liquidityForAmounts, Q96, sqrtRatioAtTick } from '@bathom/meter';
import { MandateSchema, getClient, hashkey, readSnapshot, type Mandate } from '@bathom/shared';
import {
  BaseError,
  ContractFunctionRevertedError,
  createWalletClient,
  erc20Abi,
  http,
  keccak256,
  toBytes,
  type Abi,
  type Address,
  type Hash,
  type Hex,
} from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import vaultJson from '../../../packages/shared/src/abi/BathomVault.json';
import type { RebalanceArgs, SwapArgs } from './policy';

const abi = vaultJson as unknown as Abi;

export type VaultState = {
  mandate: Mandate;
  lastSwapBlock: bigint;
  idle0: bigint;
  idle1: bigint;
  /** sqrt price of the vault's own TWAP reference: what the vault values everything at. */
  refSqrtPriceX96: bigint;
};

export interface VaultClient {
  readState(block?: bigint): Promise<VaultState>;
  /** Operator nonce: `pending > latest` means a tx of ours is still in the mempool. */
  nonces(): Promise<{ latest: number; pending: number }>;
  receipt(hash: Hash): Promise<'success' | 'reverted' | null>;
  rebalance(a: RebalanceArgs, reason: string): Promise<Hash>;
  swap(a: SwapArgs, reason: string): Promise<Hash>;
}

/** A named custom error from the vault, decoded with its ABI. */
export class VaultRevert extends Error {
  constructor(
    readonly errorName: string,
    readonly args: readonly unknown[] = [],
  ) {
    super(`${errorName}(${args.join(', ')})`);
  }
}

// Vault arithmetic: price is token1 raw per token0 raw = sqrt^2 / 2^192.
const toUsd = (a0: bigint, sqrt: bigint) => (((a0 * sqrt) / Q96) * sqrt) / Q96;
const fromUsd = (usd: bigint, sqrt: bigint) => (((usd * Q96) / sqrt) * Q96) / sqrt;
const less1pct = (x: bigint) => (x * 99n) / 100n;

/**
 * Scale idle balances plus the position to `notionalUsd` at the vault's reference price,
 * swap the side that is over the band's ratio, and cap the received side by what the
 * swap is guaranteed to deliver. Mins are the expected usage less 1%.
 */
export function planRebalance(i: {
  lo: number;
  hi: number;
  notionalUsd: number;
  cur: bigint;
  ref: bigint;
  idle0: bigint;
  idle1: bigint;
  position: { tickLower: number; tickUpper: number; liquidity: bigint } | null;
}) {
  const sa = sqrtRatioAtTick(i.lo);
  const sb = sqrtRatioAtTick(i.hi);
  const [p0, p1] = i.position
    ? amountsForLiquidity(
        i.cur,
        sqrtRatioAtTick(i.position.tickLower),
        sqrtRatioAtTick(i.position.tickUpper),
        i.position.liquidity,
      )
    : [0n, 0n];
  const have0 = i.idle0 + p0;
  const have1 = i.idle1 + p1;
  const total = toUsd(have0, i.ref) + have1;
  const notional = BigInt(Math.floor(i.notionalUsd * 1e6));
  const target = notional < total ? notional : total;

  // Value split of one unit of liquidity in the new band at the pool price.
  const [x, y] = amountsForLiquidity(i.cur, sa, sb, 10n ** 24n);
  const x6 = toUsd(x, i.ref);
  const t0 = fromUsd((target * x6) / (x6 + y), i.ref);
  const t1 = target - toUsd(t0, i.ref);

  let a0 = t0;
  let a1 = t1;
  let swapIn = 0n;
  let swapMinOut = 0n;
  const swapZeroForOne = have0 > t0;
  if (swapZeroForOne) {
    swapIn = have0 - t0;
    swapMinOut = less1pct(toUsd(swapIn, i.ref)) + 1n;
    a1 = a1 < have1 + swapMinOut ? a1 : have1 + swapMinOut;
  } else if (have1 > t1) {
    swapIn = have1 - t1;
    swapMinOut = less1pct(fromUsd(swapIn, i.ref)) + 1n;
    a0 = a0 < have0 + swapMinOut ? a0 : have0 + swapMinOut;
  }

  const L = liquidityForAmounts(i.cur, sa, sb, a0, a1);
  const [u0, u1] = amountsForLiquidity(i.cur, sa, sb, L);
  return { a0, a1, min0: less1pct(u0), min1: less1pct(u1), swapZeroForOne, swapIn, swapMinOut };
}

export function createVaultClient(env: {
  RPC_URL: string;
  OPERATOR_PRIVATE_KEY: Hex;
  VAULT_ADDRESS: Address;
}): VaultClient {
  const pub = getClient();
  const account = privateKeyToAccount(env.OPERATOR_PRIVATE_KEY);
  const wallet = createWalletClient({ account, chain: hashkey, transport: http(env.RPC_URL) });
  const address = env.VAULT_ADDRESS;
  const read = <T>(functionName: string, block?: bigint) =>
    pub.readContract({ address, abi, functionName, blockNumber: block }) as Promise<T>;

  async function readState(block?: bigint): Promise<VaultState> {
    const [t0, t1] = await Promise.all([read<Address>('token0'), read<Address>('token1')]);
    const bal = (token: Address) =>
      pub.readContract({
        address: token,
        abi: erc20Abi,
        functionName: 'balanceOf',
        args: [address],
        blockNumber: block,
      });
    const [m, lastSwapBlock, ref, idle0, idle1] = await Promise.all([
      read<readonly unknown[]>('mandate', block),
      read<bigint>('lastSwapBlock', block),
      read<readonly [bigint, number]>('referencePrice', block),
      bal(t0),
      bal(t1),
    ]);
    // Positional tuple in ABI order (ARCHITECTURE 4.2).
    const keys = [
      'maxWidthTicks',
      'maxCenterDevBps',
      'twapWindow',
      'maxNotionalUsd',
      'maxSwapUsd',
      'maxSwapDevBps',
      'swapCooldownBlocks',
      'stopLossBps',
    ];
    const mandate = MandateSchema.parse(Object.fromEntries(keys.map((k, n) => [k, m[n]])));
    return { mandate, lastSwapBlock, idle0, idle1, refSqrtPriceX96: ref[0] };
  }

  // Simulate first so a named revert surfaces before any gas is spent.
  async function send(functionName: string, args: readonly unknown[]): Promise<Hash> {
    try {
      const { request } = await pub.simulateContract({ account, address, abi, functionName, args });
      return await wallet.writeContract(request);
    } catch (e) {
      const r =
        e instanceof BaseError ? e.walk((x) => x instanceof ContractFunctionRevertedError) : null;
      if (r instanceof ContractFunctionRevertedError && r.data)
        throw new VaultRevert(r.data.errorName, r.data.args ?? []);
      throw e;
    }
  }

  return {
    readState,
    nonces: async () => ({
      latest: await pub.getTransactionCount({ address: account.address, blockTag: 'latest' }),
      pending: await pub.getTransactionCount({ address: account.address, blockTag: 'pending' }),
    }),
    receipt: async (hash) => {
      try {
        return (await pub.getTransactionReceipt({ hash })).status;
      } catch (e) {
        if (e instanceof BaseError && e.name === 'TransactionReceiptNotFoundError') return null;
        throw e;
      }
    },
    async rebalance(a, reason) {
      const [snap, st] = await Promise.all([
        readSnapshot({ vault: address, withObserve: false }),
        readState(),
      ]);
      const p = planRebalance({
        ...a,
        cur: snap.sqrtPriceX96,
        ref: st.refSqrtPriceX96,
        idle0: st.idle0,
        idle1: st.idle1,
        position: snap.position,
      });
      return send('rebalance', [
        a.lo,
        a.hi,
        p.a0,
        p.a1,
        p.min0,
        p.min1,
        p.swapZeroForOne,
        p.swapIn,
        p.swapMinOut,
        keccak256(toBytes(reason)),
      ]);
    },
    async swap(a, reason) {
      const st = await readState();
      const zeroForOne = a.sell === 'WBTC';
      const usd = BigInt(Math.floor(a.amountUsd * 1e6));
      const amountIn = zeroForOne ? fromUsd(usd, st.refSqrtPriceX96) : usd;
      const refOut = zeroForOne ? usd : fromUsd(usd, st.refSqrtPriceX96);
      return send('swap', [
        zeroForOne,
        amountIn,
        less1pct(refOut) + 1n,
        keccak256(toBytes(reason)),
      ]);
    },
  };
}

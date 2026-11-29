import {
  getClient,
  hashkey,
  MandateSchema,
  POOL,
  poolAbi,
  readSnapshot,
  type Mandate,
} from '@bathom/shared';
import { amountsForLiquidity, sqrtRatioAtTick, sqrtX96ToPrice } from '@bathom/meter';
import { encodeFunctionData, erc20Abi, type Address } from 'viem';
import vaultAbi from '../../../../../packages/shared/src/abi/BathomVault.json';
import Bar from '../../../components/console/vault/Bar';
import Controls from '../../../components/console/vault/Controls';
import { headroom } from '../../../components/console/vault/headroom';
import s from '../../../components/console/vault/vault.module.css';

export const dynamic = 'force-dynamic';

const usd = (n: number) => `$${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

async function load(vault: Address) {
  const client = getClient();
  const mandateOutputs = vaultAbi.find((e) => e.name === 'mandate')?.outputs ?? [];
  const call = (functionName: string) => ({ address: vault, abi: vaultAbi, functionName });
  const [snap, [owner, paused, rawMandate, hwm, value], [t0, t1]] = await Promise.all([
    readSnapshot({ vault }),
    client.multicall({
      allowFailure: false,
      contracts: ['owner', 'paused', 'mandate', 'hwm', 'value'].map(call) as never,
    }) as Promise<[Address, boolean, readonly unknown[], bigint, bigint]>,
    client.multicall({
      allowFailure: false,
      contracts: ['token0', 'token1'].map((functionName) => ({
        address: POOL,
        abi: poolAbi,
        functionName,
      })) as never,
    }) as Promise<[Address, Address]>,
  ]);
  const [idle0, idle1] = (await client.multicall({
    allowFailure: false,
    contracts: [t0, t1].map((address) => ({
      address,
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: [vault],
    })) as never,
  })) as [bigint, bigint];
  const mandate: Mandate = MandateSchema.parse(
    Object.fromEntries(mandateOutputs.map((o, i) => [o.name, rawMandate[i]])),
  );
  return { snap, owner, paused, mandate, hwm, value, idle0, idle1 };
}

export default async function VaultPage() {
  const vault = (process.env.VAULT_ADDRESS || null) as Address | null;
  if (!vault)
    return (
      <main>
        <h1>Vault</h1>
        <p>Vault not deployed yet.</p>
      </main>
    );

  let d: Awaited<ReturnType<typeof load>>;
  try {
    d = await load(vault);
  } catch (e) {
    return (
      <main>
        <h1>Vault</h1>
        <p role="alert">Vault unavailable: {(e as Error).message}</p>
      </main>
    );
  }

  // WBTC is token0 (8 decimals), USDT token1 (6).
  const price = (sqrt: bigint) => sqrtX96ToPrice(sqrt, 8, 6);
  const spot = price(d.snap.sqrtPriceX96);
  const pos = d.snap.position?.liquidity ? d.snap.position : null;
  const band = pos && {
    lo: price(sqrtRatioAtTick(pos.tickLower)),
    hi: price(sqrtRatioAtTick(pos.tickUpper)),
    width: pos.tickUpper - pos.tickLower,
  };
  const [p0, p1] = pos
    ? amountsForLiquidity(
        d.snap.sqrtPriceX96,
        sqrtRatioAtTick(pos.tickLower),
        sqrtRatioAtTick(pos.tickUpper),
        pos.liquidity,
      )
    : [0n, 0n];
  const wbtcUsd = (n: bigint) => (Number(n) / 1e8) * spot;
  const usdtUsd = (n: bigint) => Number(n) / 1e6;
  const h = headroom(d.mandate, { width: band?.width ?? 0, value: d.value, hwm: d.hwm });
  const tripData = encodeFunctionData({ abi: vaultAbi, functionName: 'trip' });

  return (
    <main className={s.grid}>
      <h1>Vault</h1>
      <p className={s.muted}>
        <span className={s.mono}>{vault}</span> · {d.paused ? 'Paused' : 'Active'} · value{' '}
        {usd(usdtUsd(d.value))} at the reference price
      </p>

      <section className={s.card}>
        <h2>Band</h2>
        {band ? (
          <p>
            {usd(band.lo)} to {usd(band.hi)} per WBTC ({((band.lo / spot - 1) * 100).toFixed(2)}% /
            +{((band.hi / spot - 1) * 100).toFixed(2)}% from spot {usd(spot)}), {band.width} ticks
          </p>
        ) : (
          <p>No position. Liquidity is out of the pool.</p>
        )}
      </section>

      <section className={s.card}>
        <h2>Inventory</h2>
        <p>
          In position: WBTC {usd(wbtcUsd(p0))}, USDT {usd(usdtUsd(p1))}
        </p>
        <p>
          Idle in vault: WBTC {usd(wbtcUsd(d.idle0))}, USDT {usd(usdtUsd(d.idle1))}
        </p>
      </section>

      <section className={s.card}>
        <h2>Fees and impermanent loss</h2>
        <p className={s.muted}>Fees earned: not tracked yet. Impermanent loss: not tracked yet.</p>
      </section>

      <section className={s.card}>
        <h2>Mandate headroom</h2>
        <Bar
          label="Band width"
          pct={h.widthPct}
          note={`${band?.width ?? 0} of ${d.mandate.maxWidthTicks} ticks`}
        />
        <Bar
          label="Notional"
          pct={h.notionalPct}
          note={`${usd(usdtUsd(d.value))} of ${usd(usdtUsd(d.mandate.maxNotionalUsd))}`}
        />
        <Bar
          label="Stop-loss distance"
          pct={h.stopLossPct ?? 0}
          note={
            h.stopLossPct === null
              ? 'no value yet'
              : `value can fall ${h.stopLossPct.toFixed(1)}% before trip (hwm ${usd(usdtUsd(d.hwm))} x ${d.mandate.stopLossBps / 100}%)`
          }
        />
      </section>

      <Controls
        vault={vault}
        owner={d.owner}
        paused={d.paused}
        tripData={tripData}
        tripLink={`${hashkey.blockExplorers.default.url}/address/${vault}?tab=write_contract`}
      />
    </main>
  );
}

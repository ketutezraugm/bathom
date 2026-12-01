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
import Link from 'next/link';
import type { ReactNode } from 'react';
import { encodeFunctionData, erc20Abi, type Address } from 'viem';
import vaultAbi from '../../../../../packages/shared/src/abi/BathomVault.json';
import CopyHash from '../../../components/CopyHash';
import Echogram, { type Level } from '../../../components/Echogram';
import { Glossary, Term } from '../../../components/Glossary';
import Bar from '../../../components/console/vault/Bar';
import {
  OwnerControls,
  TripControl,
  VaultWallet,
} from '../../../components/console/vault/Controls';
import { headroom } from '../../../components/console/vault/headroom';
import s from '../../../components/console/vault/vault.module.css';
import ui from '../../../components/ui.module.css';

export const dynamic = 'force-dynamic';

const usd = (n: number) => `$${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
// A real minus sign for negative percentages.
const signed = (n: number) => `${n < 0 ? '−' : '+'}${Math.abs(n).toFixed(1)}%`;
const ROWS = 16;
const COLS = 24;
const panel = `${ui.panel} ${s.panel}`;
const note = `${ui.muted} ${ui.stamp}`;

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

function Shell({ children }: { children: ReactNode }) {
  return (
    <main id="main" className={s.page}>
      {children}
    </main>
  );
}

export default async function VaultPage() {
  const vault = (process.env.VAULT_ADDRESS || null) as Address | null;
  if (!vault)
    return (
      <Shell>
        <h1>Vault</h1>
        <p>Vault not deployed yet.</p>
      </Shell>
    );

  let d: Awaited<ReturnType<typeof load>>;
  try {
    d = await load(vault);
  } catch (e) {
    return (
      <Shell>
        <h1>Vault</h1>
        <p role="alert">Vault unavailable: {(e as Error).message}</p>
      </Shell>
    );
  }

  // WBTC is token0 (8 decimals), USDT token1 (6).
  const price = (sqrt: bigint) => sqrtX96ToPrice(sqrt, 8, 6);
  const atTick = (tick: number) => price(sqrtRatioAtTick(tick));
  const spot = price(d.snap.sqrtPriceX96);
  const pos = d.snap.position?.liquidity ? d.snap.position : null;
  const band = pos && {
    lo: atTick(pos.tickLower),
    hi: atTick(pos.tickUpper),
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
  const tripLink = `${hashkey.blockExplorers.default.url}/address/${vault}?tab=write_contract`;

  // One strip of the pool's price range now: the history read is not built, so every column is the same moment.
  const half = Math.max(240, band?.width ?? 0);
  const step = (2 * half) / ROWS;
  const column: Level[] = Array.from({ length: ROWS }, (_, r) => {
    const t = d.snap.tick + half - (r + 0.5) * step;
    if (!pos || t < pos.tickLower || t >= pos.tickUpper) return 1;
    return r === Math.floor(half / step) ? 4 : 3;
  });
  const columns = Array.from({ length: COLS }, () => column);

  const stopLimit = (10_000 - d.mandate.stopLossBps) / 100;
  const stopPct = d.mandate.stopLossBps / 100;
  const valueUsd = usdtUsd(d.value);
  const thresholdUsd = usdtUsd(h.threshold);
  const aboveUsd = valueUsd - thresholdUsd;
  const bars = [
    {
      label: 'Band width',
      note: `${band?.width ?? 0} of ${d.mandate.maxWidthTicks} ticks`,
      pct: h.widthPct,
      aria: band ? `${Math.round(h.widthPct)}% of the width limit used` : 'No band, 0% used',
    },
    {
      label: 'Notional',
      note: `${usd(valueUsd)} of ${usd(usdtUsd(d.mandate.maxNotionalUsd))}`,
      pct: h.notionalPct,
      aria: `${Math.round(h.notionalPct)}% of the notional limit used`,
    },
    {
      label: `Drawdown toward the stop-loss at ${usd(thresholdUsd)}`,
      note:
        h.drawdownPct === null ? 'no value yet' : `${h.drawdownPct.toFixed(1)}% of ${stopLimit}%`,
      pct: h.stopBarPct ?? 0,
      aria:
        h.drawdownPct === null
          ? 'No value yet, so no drawdown'
          : `${Math.round(h.stopBarPct ?? 0)}% of the way to the stop-loss`,
    },
  ];

  return (
    <VaultWallet
      vault={vault}
      owner={d.owner}
      paused={d.paused}
      tripData={tripData}
      tripLink={tripLink}
    >
      <Shell>
        <div className={s.titleBlock}>
          <h1>Vault</h1>
          <p className={`${s.meta} ${d.paused ? s.paused : ''}`}>
            <CopyHash value={vault} label="vault address" />
            <span className={s.status}>
              <span className={s.dot} aria-hidden="true" />
              {d.paused ? 'Paused' : 'Active'}
            </span>
            <span>
              value {usd(valueUsd)} at the 30-minute average price · block {String(d.snap.block)}
            </span>
          </p>
        </div>

        <section aria-labelledby="band-h" className={s.section}>
          <h2 id="band-h" className={s.sectionTitle}>
            Band
          </h2>
          {band ? (
            <div className={s.band}>
              <span className={ui.figure}>
                {usd(band.lo)}–{usd(band.hi)} per WBTC
              </span>
              <span className={ui.muted}>
                {signed((band.lo / spot - 1) * 100)} / {signed((band.hi / spot - 1) * 100)} vs the
                spot price {usd(spot)} · {band.width} <Term>ticks</Term>, about ±
                {(band.width / 200).toFixed(1)}% (1 tick ≈ 0.01% of price)
              </span>
            </div>
          ) : (
            <p className={s.noPos}>No position. Liquidity is out of the pool.</p>
          )}
          {d.paused && (
            <p className={s.strong}>Paused. The agent makes no changes until the owner unpauses.</p>
          )}
          <Echogram
            columns={columns}
            aspect={1}
            y={[usd(atTick(d.snap.tick + half)), usd(spot), usd(atTick(d.snap.tick - half))]}
            x={['', '', `now · ${usd(spot)}`]}
            label={
              band
                ? `Our band, ${usd(band.lo)} to ${usd(band.hi)}, inside the pool's current price range.`
                : 'No band: only other liquidity in the pool.'
            }
          />
          <div className={ui.legend}>
            <span>
              <span
                className={ui.swatch}
                style={{ background: 'var(--echo-3)' }}
                aria-hidden="true"
              />
              Our band
            </span>
            <span>
              <span
                className={ui.swatch}
                style={{ background: 'var(--echo-1)' }}
                aria-hidden="true"
              />
              Other liquidity
            </span>
            <span>
              The pool&apos;s price range now. The 24-hour trace arrives with the history.
            </span>
          </div>
        </section>

        <div className={s.panels}>
          <OwnerControls />

          <section className={panel} aria-labelledby="inv-h">
            <h2 id="inv-h">Inventory</h2>
            <table className={s.table}>
              <thead>
                <tr>
                  <th />
                  <th>WBTC, in USD</th>
                  <th>USDT, in USD</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">In position</th>
                  <td>{usd(wbtcUsd(p0))}</td>
                  <td>{usd(usdtUsd(p1))}</td>
                </tr>
                <tr>
                  <th scope="row">Idle in vault</th>
                  <td>{usd(wbtcUsd(d.idle0))}</td>
                  <td>{usd(usdtUsd(d.idle1))}</td>
                </tr>
              </tbody>
            </table>
            <p className={note}>Fees earned and impermanent loss: not tracked yet.</p>
          </section>

          <section className={panel} aria-labelledby="head-h">
            <h2 id="head-h">Mandate headroom</h2>
            <p className={note}>
              Each bar fills toward its limit. A full bar means the limit is reached.
            </p>
            {bars.map((b) => (
              <Bar key={b.label} {...b} />
            ))}
            <p className={note}>
              Band width can change from <Link href="/console">Chat</Link> without typing; the
              limits change only with the owner wallet.
            </p>
          </section>

          <section className={panel} aria-labelledby="sl-h">
            <h2 id="sl-h">Stop-loss</h2>
            {d.hwm > 0n ? (
              <p className={s.figureBlock}>
                <span className={ui.figure}>{usd(thresholdUsd)}</span>
                <span className={ui.muted}>
                  Trips below this value: {stopPct}% of the {usd(usdtUsd(d.hwm))} high.{' '}
                  {aboveUsd > 0
                    ? `Value is ${((aboveUsd / thresholdUsd) * 100).toFixed(0)}% (${usd(aboveUsd)}) above it now.`
                    : 'Value is at or below it now, so trip() works.'}
                </span>
              </p>
            ) : (
              <p className={ui.muted}>No value yet, so there is no stop-loss line.</p>
            )}
            <p className={ui.muted}>
              Anyone can call <span className={s.code}>trip()</span>. It only works once value is
              below the <Term>stop-loss</Term> line, and pulls the liquidity out.
            </p>
            <TripControl />
          </section>
        </div>

        <Glossary
          items={[
            ['Tick', 'The pool’s price step, about 0.01% of price.'],
            ['Notional', 'What the vault holds, valued at the 30-minute average price.'],
            [
              'Pause',
              'Pulls the liquidity out of the pool into the vault and stops the agent. Owner only.',
            ],
            [
              'Stop-loss',
              `A floor at ${stopPct}% of the vault’s highest value. Below it, anyone can call trip(), which pulls the liquidity out and pauses the vault.`,
            ],
            [
              'Mandate',
              'The limits the vault contract enforces: band width, notional, pool, stop-loss.',
            ],
          ]}
        />
      </Shell>
    </VaultWallet>
  );
}

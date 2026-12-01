import { getClient, MandateSchema, readSnapshot, type Mandate } from '@bathom/shared';
import { sqrtRatioAtTick, sqrtX96ToPrice } from '@bathom/meter';
import Link from 'next/link';
import type { Address } from 'viem';
import { Glossary, Term } from '../../components/Glossary';
import Chat from '../../components/console/chat/Chat';
import styles from '../../components/console/chat/chat.module.css';
import ui from '../../components/ui.module.css';
import vaultAbi from '../../../../packages/shared/src/abi/BathomVault.json';

export const dynamic = 'force-dynamic';

const usd = (n: number) => `$${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
const signed = (n: number) => `${n < 0 ? '−' : '+'}${Math.abs(n).toFixed(1)}%`;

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

async function readBand(vault: Address) {
  try {
    const snap = await readSnapshot({ vault, withObserve: false });
    const price = (sqrt: bigint) => sqrtX96ToPrice(sqrt, 8, 6); // WBTC 8 decimals, USDT 6
    const spot = price(snap.sqrtPriceX96);
    const pos = snap.position?.liquidity ? snap.position : null;
    return {
      ok: true as const,
      block: snap.block,
      paused: snap.vault?.paused ?? false,
      spot,
      band: pos && {
        lo: price(sqrtRatioAtTick(pos.tickLower)),
        hi: price(sqrtRatioAtTick(pos.tickUpper)),
        width: pos.tickUpper - pos.tickLower,
      },
    };
  } catch {
    return { ok: false as const };
  }
}

function Readout({ r, limit }: { r: Awaited<ReturnType<typeof readBand>>; limit?: number }) {
  if (!r.ok)
    return (
      <p role="alert" className={styles.strong}>
        Band unavailable: the chain read failed. Reload to try again.
      </p>
    );
  const b = r.band;
  return (
    <div className={styles.stack}>
      <h1 className={ui.headRow}>
        <span className={styles.small}>Band now</span>
        <span className={ui.figure}>
          {b ? `${usd(b.lo)}–${usd(b.hi)} per WBTC` : 'No position'}
        </span>
      </h1>
      <span className={ui.muted}>
        {b ? (
          <>
            {signed((b.lo / r.spot - 1) * 100)} / {signed((b.hi / r.spot - 1) * 100)} vs the spot
            price {usd(r.spot)} · {b.width}
            {limit ? ` of ${limit}` : ''} <Term>ticks</Term>, about ±{(b.width / 200).toFixed(1)}%
            ·{' '}
          </>
        ) : (
          'Liquidity is out of the pool. · '
        )}
        {r.paused ? 'Paused' : 'Active'} · Block {r.block.toString()}
      </span>
      <p className={`${ui.muted} ${styles.small}`}>
        The 24-hour trace of the band is on <Link href="/console/vault">Vault</Link> and the{' '}
        <Link href="/">live pool</Link>.
      </p>
    </div>
  );
}

export default async function Console() {
  const vault = (process.env.VAULT_ADDRESS || null) as Address | null;
  const [mandate, state] = vault
    ? await Promise.all([readMandate(vault), readBand(vault)])
    : [null, null];
  return (
    <main id="main" className={styles.main}>
      {state ? (
        <Chat
          mandate={mandate}
          vault={vault}
          width={state.ok ? (state.band?.width ?? null) : null}
          readout={<Readout r={state} limit={mandate?.maxWidthTicks} />}
        />
      ) : (
        <>
          <h1 className={ui.figure}>Console</h1>
          <p role="alert" className={styles.strong}>
            No vault is configured, so there is no band to show or change.
          </p>
        </>
      )}
      <Glossary
        items={[
          ['Band', 'The price range our liquidity covers, written as $low–$high per WBTC.'],
          [
            'Tick',
            'The pool’s price step, about 0.01% of price. 200 ticks is a band about 2% wide.',
          ],
          ['Headroom', 'How much wider the band can go before it hits the mandate limit.'],
          [
            'Mandate',
            'The limits the vault contract enforces on chain. Only the owner wallet can change them.',
          ],
          ['Recentre', 'Moving the band back around the price after the price leaves it.'],
        ]}
      />
    </main>
  );
}

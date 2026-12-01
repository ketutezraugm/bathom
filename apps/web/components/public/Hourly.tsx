import Link from 'next/link';
import type { Report } from '../../lib/data';
import CopyHash from '../CopyHash';
import Icon from '../Icon';
import ui from '../ui.module.css';
import { hourRange, num, paymentWords, usdc } from './format';
import s from './public.module.css';

const share = (r: Report) =>
  r.blocks_total ? Math.round((r.blocks_in_band / r.blocks_total) * 100) : 0;

/** Held vs not held as a proportion; the API has no per-block data, so this is not a block map. */
function HeldBar({ r, tall }: { r: Report; tall?: boolean }) {
  const held = r.blocks_total ? (r.blocks_in_band / r.blocks_total) * 100 : 0;
  return (
    <div
      className={tall ? s.bar : s.mini}
      role="img"
      aria-label={`Held in ${num(r.blocks_in_band)} of ${num(r.blocks_total)} blocks.`}
    >
      <div style={{ width: `${held}%` }} />
    </div>
  );
}

function Latest({ r }: { r: Report }) {
  const held = r.blocks_in_band;
  return (
    <article className={`${ui.panel} ${s.card}`}>
      <div className={s.stackTight}>
        <span className={ui.figure}>
          {num(held)} of {num(r.blocks_total)} blocks
        </span>
        <span className={`${ui.mono} ${ui.muted}`}>
          {hourRange(r.hour_start)} UTC, the latest hour
        </span>
      </div>
      <p>
        <strong>
          Owed {usdc(r.owed_usd_micros)} USDC. {paymentWords(r.payment)}
        </strong>{' '}
        Our liquidity was within 2% of the price for {share(r)}% of the hour.
      </p>
      {/* The EAS explorer URL is unverified, so the record id copies but does not link out. */}
      <p className={s.attest}>
        {r.meter_uid ? (
          <>
            Recorded on EAS as <CopyHash value={r.meter_uid} label="EAS record" />
          </>
        ) : (
          'EAS record pending.'
        )}
      </p>
      {r.payment?.hsp_tx_hash && (
        <details className={ui.details}>
          <summary>
            <Icon name="chevron" size="sm" />
            Payment reference
          </summary>
          <dl className={ui.gloss}>
            <dt>HSP payment, QA testnet</dt>
            <dd>
              <CopyHash value={r.payment.hsp_tx_hash} label="HSP payment" />
            </dd>
          </dl>
        </details>
      )}
      <div className={s.stackTight}>
        <HeldBar r={r} tall />
        <div className={ui.legend}>
          <span>
            <span
              className={ui.swatch}
              style={{ background: 'var(--echo-2)' }}
              aria-hidden="true"
            />
            Held: our depth was there ({num(held)})
          </span>
          <span>
            <span className={s.notHeldKey} aria-hidden="true" />
            Not held, not paid ({num(r.blocks_total - held)})
          </span>
        </div>
      </div>
    </article>
  );
}

export default function Hourly({ items, failed }: { items: Report[] | null; failed: boolean }) {
  if (!items)
    return failed ? (
      <p>Reports are unavailable right now.</p>
    ) : (
      <div className={`${ui.panel} ${s.card}`} aria-busy="true">
        <div className={s.skeleton} />
        <div className={s.skeleton} />
      </div>
    );
  const [latest, ...rest] = items;
  if (!latest) return <p>No hours metered yet. The first report lands at the top of the hour.</p>;
  return (
    <div className={s.stack}>
      <Latest r={latest} />
      <div>
        {rest.slice(0, 4).map((r) => (
          <div key={r.hour_start} className={s.hrow}>
            <span className={ui.mono}>{hourRange(r.hour_start)}</span>
            <HeldBar r={r} />
            <span>
              Held in {num(r.blocks_in_band)} of {num(r.blocks_total)} blocks ({share(r)}%). Owed{' '}
              {usdc(r.owed_usd_micros)} USDC. {paymentWords(r.payment)}
            </span>
          </div>
        ))}
      </div>
      <Link href="/history" className={s.self}>
        Every hour in Run history
      </Link>
    </div>
  );
}

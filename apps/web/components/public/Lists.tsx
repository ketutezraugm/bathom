import type { FeedItem, Report } from '../../lib/data';
import s from './public.module.css';

const EMPTY = 'No hours metered yet. The first report lands at the top of the hour.';
const tx = (h: string) => `https://hsk.blockscout.com/tx/${h}`;
const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-GB');

export function Feed({ items, failed }: { items: FeedItem[] | null; failed: boolean }) {
  if (!items)
    return failed ? (
      <p>Actions are unavailable right now.</p>
    ) : (
      <div className={s.skeleton} aria-busy="true" />
    );
  if (!items.length) return <p>No actions yet.</p>;
  return (
    <ul className={s.list}>
      {items.map((a) => (
        <li key={a.id}>
          <span className={s.mono}>{clock(a.ts)}</span> {a.kind}: {a.reason}{' '}
          {a.tx_hash && (
            <a href={tx(a.tx_hash)} className={s.mono}>
              tx {a.tx_hash.slice(0, 10)}
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

export function Reports({ items, failed }: { items: Report[] | null; failed: boolean }) {
  if (!items)
    return failed ? (
      <p>Reports are unavailable right now.</p>
    ) : (
      <div className={s.skeleton} aria-busy="true" />
    );
  if (!items.length) return <p>{EMPTY}</p>;
  return (
    <ul className={s.list}>
      {items.map((r) => (
        <li key={r.hour_start}>
          <strong>{new Date(r.hour_start).toLocaleString()}</strong>: held {r.blocks_in_band} of{' '}
          {r.blocks_total} blocks, owed ${(r.owed_usd_micros / 1e6).toFixed(2)}.{' '}
          {/* EAS explorer URL is unverified, so the UID is shown, not linked. */}
          <span className={s.mono}>
            EAS {r.meter_uid ? r.meter_uid.slice(0, 10) : 'pending'}
          </span>{' '}
          <span className={s.mono}>
            HSP (QA testnet): {r.payment?.status ?? 'none'}
            {r.payment?.hsp_tx_hash && ` ${r.payment.hsp_tx_hash.slice(0, 10)}`}
          </span>
        </li>
      ))}
    </ul>
  );
}

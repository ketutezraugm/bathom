import { useMemo, useState } from 'react';
import { liquidityByPrice, sqrtX96ToPrice } from '@bathom/meter';
import type { History, Report, Snapshot, TickInfo } from '../../lib/data';
import { poolState } from '../../lib/impact-client';
import Echogram, { type Level } from '../Echogram';
import { Term } from '../Glossary';
import ui from '../ui.module.css';
import { usd } from './format';
import SampleTag from './SampleTag';
import s from './public.module.css';

const ROWS = 28;
const COLS = 72;
const HALF_PCT = 4.2; // 28 rows of 0.3%
const HOUR = 3.6e6;

/** One column: our band (brightest at the price row) over the full-range field. Top row = highest price. */
function column(pool: Snapshot, ticks: TickInfo[], withUs: boolean) {
  const st = poolState(pool);
  const price = sqrtX96ToPrice(st.sqrtPriceX96, st.dec0, st.dec1);
  const levels = liquidityByPrice(st, ticks, pool.position, HALF_PCT, ROWS)
    .map((b): Level => {
      if (withUs && b.ourUsd > 0) return b.priceLo <= price && price < b.priceHi ? 4 : 3;
      return b.usd - b.ourUsd > 0 ? 1 : 0;
    })
    .reverse();
  return { levels, price };
}

/** Last 24 hour slots, oldest first, each with its report if there is one. */
function hourSlots(reports: Report[]) {
  const now = Math.floor(Date.now() / HOUR) * HOUR;
  const byHour = new Map(
    reports.map((r) => [Math.floor(Date.parse(r.hour_start) / HOUR) * HOUR, r]),
  );
  return Array.from({ length: 24 }, (_, i) => byHour.get(now - (23 - i) * HOUR) ?? null);
}

const cents = (r: Report) => String(Math.round(r.owed_usd_micros / 1e4));

function PaidRow({ reports }: { reports: Report[] }) {
  const slots = useMemo(() => hourSlots(reports), [reports]);
  const paid = slots.filter((r) => r?.payment?.status === 'payment-safe').length;
  const waiting = slots.filter((r) => r?.payment?.status === 'paused_for_owner').length;
  const label = `What the client paid each hour, in US cents: ${paid} paid hours, ${waiting} waiting for the client owner, the current hour still running.`;
  return (
    <div className={s.axisRow}>
      <Term>
        <span className={s.axisLabel}>
          Paid
          <br />
          cents
        </span>
      </Term>
      <div className={s.paid} role="img" aria-label={label}>
        {slots.map((r, i) => {
          const status = r?.payment?.status;
          const text =
            r && (status === 'payment-safe' || status === 'paused_for_owner')
              ? cents(r)
              : status === 'skipped_zero'
                ? '0'
                : '';
          return (
            <span
              key={i}
              className={`${i < 16 ? s.old : ''} ${status === 'paused_for_owner' ? s.waiting : text ? s.paidCell : s.emptyCell}`}
            >
              {text}
            </span>
          );
        })}
      </div>
    </div>
  );
}

type Props = {
  pool: Snapshot | null;
  ticks: TickInfo[] | null;
  reports: Report[] | null;
  history: History | null;
  failed: boolean;
  sample?: boolean;
  /** Set when the page replays a recording: when it was taken, already formatted. */
  recordedAt?: string;
};

export default function Trace({
  pool,
  ticks,
  reports,
  history,
  failed,
  sample,
  recordedAt,
}: Props) {
  const [withUs, setWithUs] = useState(true);
  const ready = pool && ticks;
  const premint = ready && !pool.position;
  const col = useMemo(
    () => (ready ? column(pool, ticks, withUs) : null),
    [pool, ticks, ready, withUs],
  );
  // The 24 h history when it has loaded; until then the current snapshot repeated.
  const columns = useMemo(
    () =>
      history
        ? withUs
          ? history.columns
          : history.without
        : Array.from({ length: COLS }, () => col?.levels ?? Array<Level>(ROWS).fill(0)),
    [history, col, withUs],
  );
  const last = columns[columns.length - 1];
  const price = col?.price ?? 0;
  const y = col
    ? ([usd(price * (1 + HALF_PCT / 100)), usd(price), usd(price * (1 - HALF_PCT / 100))] as [
        string,
        string,
        string,
      ])
    : undefined;
  const overlay = premint
    ? 'No band yet. After the first mint, a coral band holds near the price.'
    : failed && !pool
      ? 'Chain data is unavailable right now.'
      : '';
  const label = premint
    ? 'Liquidity by price. Only full-range liquidity so far; our band appears after the first mint.'
    : col
      ? `Liquidity by price${history ? ' over the last 24 hours, one column per 20 minutes, newest at the right' : ' right now'}. Our band is about 1% either side of ${usd(price)}.${withUs ? '' : ' Our band is hidden.'}`
      : 'Liquidity by price is loading or unavailable.';

  return (
    <section aria-labelledby="trace-h" className={s.stackTight}>
      <div className={ui.headRow}>
        <h2 id="trace-h" className={s.traceH}>
          WBTC/USDT liquidity by price {sample && <SampleTag />}
        </h2>
        <div role="group" aria-label="Show our position" className={ui.segs}>
          <button
            type="button"
            className={ui.seg}
            aria-pressed={withUs}
            disabled={!pool?.position}
            onClick={() => setWithUs(true)}
          >
            With our position
          </button>
          <button
            type="button"
            className={ui.seg}
            aria-pressed={!withUs}
            disabled={!pool?.position}
            onClick={() => setWithUs(false)}
          >
            Without
          </button>
        </div>
      </div>
      <div className={s.plotWrap} aria-busy={!ready && !failed}>
        <Echogram
          columns={columns}
          label={label}
          y={y}
          x={history ? ['24 h ago', '8 h ago', 'now'] : undefined}
          phoneColumns={24}
        />
        {last?.some((l) => l >= 3) && <span className={s.marker} aria-hidden="true" />}
        {overlay && (
          <div className={s.overlay}>
            <p role="status">{overlay}</p>
          </div>
        )}
      </div>
      {reports && reports.length > 0 && <PaidRow reports={reports} />}
      <p className={`${ui.mono} ${ui.muted} ${s.axisText}`} aria-hidden="true">
        <span>
          {recordedAt ?? 'now'} · {col ? usd(price) : '–'}
        </span>
      </p>
      <div className={`${ui.legend} ${s.legendPad}`}>
        <span>
          <span className={ui.swatch} style={{ background: 'var(--echo-3)' }} aria-hidden="true" />
          Our band, recentred when the price leaves it
        </span>
        <span>
          <span className={ui.swatch} style={{ background: 'var(--echo-1)' }} aria-hidden="true" />
          Other liquidity, full range
        </span>
        {reports && reports.length > 0 && (
          <span>
            <span className={s.centKey} aria-hidden="true" />
            Cents of USDC paid that hour (dashed: waiting for approval)
          </span>
        )}
        <span>
          <span className={s.markKey} aria-hidden="true" />
          Blocks count while our liquidity is within 2% of the price (the bar at the right edge)
        </span>
        <span className={s.caption} aria-live="polite">
          {recordedAt
            ? `The pool with our band in it, recorded ${recordedAt} during the live run.`
            : sample
              ? 'A band from the recorded live run, drawn on the current pool. Live data replaces it once a position is open.'
              : history
                ? 'Last 24 hours, one column per 20 minutes, rebuilt from pool mint, burn and swap events. Rows are prices around the current price.'
                : col
                  ? 'The pool right now; the 24-hour history is loading.'
                  : ''}
        </span>
      </div>
    </section>
  );
}

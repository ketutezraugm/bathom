'use client';

import { useEffect, useState } from 'react';
import { fetchFeed, fetchHistory, fetchReports, fetchSnapshot, fetchTicks } from '../../lib/data';
import type { FeedItem, Report, Snapshot, TickInfo } from '../../lib/data';
import Icon from '../Icon';
import Actions from './Actions';
import Depth from './Depth';
import Hero, { fetchHealth, type Health } from './Hero';
import Hourly from './Hourly';
import How from './How';
import OutsideClients, { fetchOutsideClients, type OutsideClient } from './OutsideClients';
import Trace from './Trace';
import ui from '../ui.module.css';
import s from './public.module.css';

/** Load now and every `ms`; a failure keeps the last good value and sets `failed`. */
function usePoll<T>(load: () => Promise<T>, ms: number) {
  const [value, setValue] = useState<T | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let live = true;
    const run = () =>
      load().then(
        (v) => live && (setValue(v), setFailed(false)),
        () => live && setFailed(true),
      );
    void run();
    const id = setInterval(run, ms);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [load, ms]);
  return { value, failed };
}

const hhmm = (d: Date) => d.toISOString().slice(11, 16);

export default function Live() {
  const snap = usePoll<Snapshot>(fetchSnapshot, 10_000);
  const ticks = usePoll<TickInfo[]>(fetchTicks, 30_000);
  const history = usePoll(fetchHistory, 300_000);
  const feed = usePoll<FeedItem[]>(fetchFeed, 30_000);
  const reports = usePoll<Report[]>(fetchReports, 60_000);
  const outside = usePoll<OutsideClient[]>(fetchOutsideClients, 60_000);
  const health = usePoll<Health>(fetchHealth, 30_000);

  const pool = snap.value;
  const asOf = pool ? new Date(pool.asOf) : null;
  const ageMin = asOf ? Math.max(1, Math.floor((Date.now() - asOf.getTime()) / 60_000)) : 0;
  const stale = pool && (pool.stale || snap.failed);
  const paused = pool?.vault?.paused === true;

  return (
    <div className={s.page}>
      {stale && asOf && (
        <p className={s.note} role="status">
          Data is {ageMin} min old. Showing the last good snapshot. ({asOf.toISOString()})
        </p>
      )}
      {paused && asOf && (
        <p className={s.note} role="status">
          Market maker paused at {hhmm(asOf)} UTC. Depth now: none.
        </p>
      )}

      <div className={s.top}>
        <Hero
          pool={pool}
          poolFailed={snap.failed}
          reports={reports.value}
          reportsFailed={reports.failed}
          health={health.value}
        />
        <Trace
          pool={pool}
          ticks={ticks.value}
          reports={reports.value}
          history={history.value}
          failed={snap.failed}
        />
      </div>

      <How />

      <section id="reports" aria-labelledby="rep-h" className={s.stack}>
        <h2 id="rep-h" className={s.h2}>
          Hourly reports
        </h2>
        <p className={s.lede}>
          One report per hour. The bar shows the share of the hour’s blocks where our depth was
          there; the client paid only for those.
        </p>
        <Hourly items={reports.value} failed={reports.failed} />
        <details className={ui.details}>
          <summary>
            <Icon name="chevron" size="sm" />
            Outside clients who metered our terms
          </summary>
          <div className={s.pad}>
            <OutsideClients items={outside.value} failed={outside.failed} />
          </div>
        </details>
      </section>

      <Depth pool={pool} ticks={ticks.value} failed={snap.failed} ageMin={ageMin} />

      <section aria-labelledby="act-h" className={s.stack}>
        <h2 id="act-h" className={s.h2}>
          Agent actions
        </h2>
        <Actions items={feed.value} failed={feed.failed} />
      </section>
    </div>
  );
}

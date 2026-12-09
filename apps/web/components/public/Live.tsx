'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  fetchFeed,
  fetchHistory,
  fetchReports,
  fetchSnapshot,
  fetchTicks,
  isDemo,
} from '../../lib/data';
import { recordedRun, sampleSections } from '../../lib/sample';
import type { FeedItem, Report, Snapshot, TickInfo } from '../../lib/data';
import Icon from '../Icon';
import SampleBanner from '../SampleBanner';
import Actions from './Actions';
import Depth from './Depth';
import Hero, { fetchHealth, type Health } from './Hero';
import Hourly from './Hourly';
import How from './How';
import OutsideClients, { fetchOutsideClients, type OutsideClient } from './OutsideClients';
import SampleTag from './SampleTag';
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
const stamp = (iso: string) =>
  `${new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'UTC',
  })} UTC`;

export default function Live() {
  const snap = usePoll<Snapshot>(fetchSnapshot, 10_000);
  const ticks = usePoll<TickInfo[]>(fetchTicks, 30_000);
  const history = usePoll(fetchHistory, 300_000);
  const feed = usePoll<FeedItem[]>(fetchFeed, 30_000);
  const reports = usePoll<Report[]>(fetchReports, 60_000);
  const outside = usePoll<OutsideClient[]>(fetchOutsideClients, 60_000);
  const health = usePoll<Health>(fetchHealth, 30_000);

  // Set after mount: the server cannot see ?demo=1.
  const [demo, setDemo] = useState(false);
  useEffect(() => setDemo(isDemo()), []);
  const fx = useMemo(() => recordedRun(), []);

  const pool = snap.value;
  const fallback = sampleSections(
    { position: pool ? pool.position : undefined, reports: reports.value, feed: feed.value },
    demo,
  );
  // In demo mode the recording is the page, so its sections carry no Sample tag.
  const sample = demo ? { depth: false, reports: false, feed: false } : fallback;
  const recordedAt = demo ? stamp(fx.snapshot.asOf) : undefined;
  const depthPool = sample.depth ? fx.snapshot : pool;
  const asOf = depthPool ? new Date(depthPool.asOf) : null;
  const ageMin = asOf ? Math.max(1, Math.floor((Date.now() - asOf.getTime()) / 60_000)) : 0;
  const stale = !sample.depth && pool && (pool.stale || snap.failed);
  const paused = pool?.vault?.paused === true;

  return (
    <div className={s.page}>
      {demo ? (
        <p role="note" className={ui.banner}>
          <strong>Replay of the live run, recorded {recordedAt}.</strong> The agents have since
          stopped and the funds were withdrawn.
        </p>
      ) : (
        (sample.depth || sample.reports || sample.feed) && <SampleBanner />
      )}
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
          reports={sample.reports ? fx.reports : reports.value}
          sample={sample.reports}
          reportsFailed={reports.failed}
          health={health.value}
        />
        <Trace
          pool={depthPool}
          ticks={sample.depth ? fx.ticks : ticks.value}
          reports={sample.reports ? fx.reports : reports.value}
          history={sample.depth || demo ? null : history.value}
          sample={sample.depth}
          failed={snap.failed}
          recordedAt={recordedAt}
        />
      </div>

      <How />

      <section id="reports" aria-labelledby="rep-h" className={s.stack}>
        <h2 id="rep-h" className={s.h2}>
          Hourly reports {sample.reports && <SampleTag />}
        </h2>
        <p className={s.lede}>
          One report per hour. The bar shows the share of the hour’s blocks where our depth was
          there; the client paid only for those.
        </p>
        <Hourly
          items={sample.reports ? fx.reports : reports.value}
          failed={reports.failed}
          sample={sample.reports}
        />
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

      <Depth
        pool={depthPool}
        ticks={sample.depth ? fx.ticks : ticks.value}
        failed={snap.failed}
        ageMin={ageMin}
        sample={sample.depth}
        recordedAt={recordedAt}
      />

      <section aria-labelledby="act-h" className={s.stack}>
        <h2 id="act-h" className={s.h2}>
          Agent actions {sample.feed && <SampleTag />}
        </h2>
        <Actions
          items={sample.feed ? fx.feed : feed.value}
          failed={feed.failed}
          sample={sample.feed}
        />
      </section>
    </div>
  );
}

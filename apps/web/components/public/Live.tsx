'use client';

import { useEffect, useMemo, useState } from 'react';
import { fetchFeed, fetchReports, fetchSnapshot, fetchTicks } from '../../lib/data';
import type { FeedItem, Report, Snapshot, TickInfo } from '../../lib/data';
import { impactFor, poolState } from '../../lib/impact-client';
import DepthChart from './DepthChart';
import { Feed, Reports } from './Lists';
import OutsideClients, { fetchOutsideClients, type OutsideClient } from './OutsideClients';
import s from './public.module.css';

const usd = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const pct = (bps: number) => `${(bps / 100).toFixed(3)}%`;
const hhmm = (d: Date) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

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

export default function Live() {
  const snap = usePoll<Snapshot>(fetchSnapshot, 10_000);
  const ticks = usePoll<TickInfo[]>(fetchTicks, 30_000);
  const feed = usePoll<FeedItem[]>(fetchFeed, 30_000);
  const reports = usePoll<Report[]>(fetchReports, 60_000);
  const outside = usePoll<OutsideClient[]>(fetchOutsideClients, 60_000);
  const [size, setSize] = useState(200);
  const [sell, setSell] = useState(true);

  const pool = snap.value;
  const map = ticks.value;
  const calc = (usdSize: number, zeroForOne: boolean) =>
    pool && map ? impactFor(poolState(pool), map, pool.position, usdSize, zeroForOne) : null;
  const hero = useMemo(() => calc(200, true), [pool, map]);
  const slider = useMemo(() => calc(size, sell), [pool, map, size, sell]);

  const asOf = pool ? new Date(pool.asOf) : null;
  const ageMin = asOf ? Math.max(1, Math.floor((Date.now() - asOf.getTime()) / 60_000)) : 0;
  const stale = pool && (pool.stale || snap.failed);
  const paused = pool?.vault?.paused === true;

  return (
    <>
      <p className={s.muted}>
        Liquidity and attestations: HashKey mainnet 177. Payments: HSP QA testnet.
      </p>
      <p className={s.muted}>Agent heartbeat: not shown yet.</p>

      {stale && asOf && (
        <p className={s.banner} role="status">
          Data is {ageMin} min old. Showing the last good snapshot. ({asOf.toLocaleString()})
        </p>
      )}
      {paused && asOf && (
        <p className={s.banner} role="status">
          Market maker paused at {hhmm(asOf)}. Depth now: none.
        </p>
      )}

      <section className={s.section} aria-labelledby="hero">
        <h2 id="hero">Pool depth and price impact</h2>
        {snap.failed && !pool ? (
          <p>Chain data is unavailable right now.</p>
        ) : !hero ? (
          <div className={s.stats} aria-busy="true" aria-label="Loading">
            <div className={s.skeleton} />
            <div className={s.skeleton} />
            <div className={s.skeleton} />
          </div>
        ) : (
          <div className={s.stats}>
            <div className={s.stat}>
              <p className={s.value}>{usd(hero.depthWithin2pct)}</p>
              <p className={s.muted}>Pool depth within 2% of the price</p>
            </div>
            <div className={s.stat}>
              <p className={s.value}>
                {pct(hero.impactWithBps)} vs {pct(hero.impactWithoutBps)}
              </p>
              <p className={s.muted}>Impact of a $200 sell, with vs without our position</p>
            </div>
            <div className={s.stat}>
              {pool?.position ? (
                <p>
                  Our position is {(hero.ourShareOfTvlBps / 100).toFixed(2)}% of the pool&apos;s
                  value and{' '}
                  {hero.depthWithin2pct > 0
                    ? ((hero.ourDepthWithin2pct / hero.depthWithin2pct) * 100).toFixed(1)
                    : '0'}
                  % of its depth within 2%.
                </p>
              ) : (
                <p>Our position: not deployed yet. With and without are the same until it is.</p>
              )}
            </div>
          </div>
        )}
      </section>

      <section className={s.section} aria-labelledby="chart">
        <h2 id="chart">Liquidity by price</h2>
        <DepthChart pool={pool} ticks={map} />
      </section>

      <section className={s.section} aria-labelledby="slider">
        <h2 id="slider">Try a size</h2>
        <div className={s.row}>
          <button
            type="button"
            className={s.toggle}
            aria-pressed={sell}
            onClick={() => setSell(true)}
          >
            Sell WBTC
          </button>
          <button
            type="button"
            className={s.toggle}
            aria-pressed={!sell}
            onClick={() => setSell(false)}
          >
            Buy WBTC
          </button>
        </div>
        <label>
          Trade size: {usd(size)}
          <input
            className={s.slider}
            type="range"
            min={10}
            max={2000}
            step={10}
            value={size}
            disabled={!slider}
            onChange={(e) => setSize(Number(e.target.value))}
          />
        </label>
        <p aria-live="polite" data-testid="impact">
          {slider
            ? `${sell ? 'Selling' : 'Buying'} ${usd(size)}: impact ${pct(slider.impactWithBps)} with our position, ${pct(slider.impactWithoutBps)} without.`
            : 'Loading pool data.'}
        </p>
      </section>

      <section className={s.section} aria-labelledby="feed">
        <h2 id="feed">Agent actions</h2>
        <Feed items={feed.value} failed={feed.failed} />
      </section>

      <section className={s.section} aria-labelledby="reports">
        <h2 id="reports">Hourly reports</h2>
        <Reports items={reports.value} failed={reports.failed} />
      </section>

      <section className={s.section} aria-labelledby="outside">
        <h2 id="outside">Outside clients</h2>
        <OutsideClients items={outside.value} failed={outside.failed} />
      </section>
    </>
  );
}

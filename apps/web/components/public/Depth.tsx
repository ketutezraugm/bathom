import { useMemo, useState } from 'react';
import { amountsForLiquidity, segments, sqrtX96ToPrice } from '@bathom/meter';
import type { Snapshot, TickInfo } from '../../lib/data';
import { impactFor, poolState } from '../../lib/impact-client';
import Icon from '../Icon';
import ui from '../ui.module.css';
import { pct, usd } from './format';
import SampleTag from './SampleTag';
import s from './public.module.css';

/** Pool value in USD across every segment, to say what share sits within 2% of the price. */
function tvlUsd(pool: Snapshot, ticks: TickInfo[]) {
  const st = poolState(pool);
  const p = sqrtX96ToPrice(st.sqrtPriceX96, st.dec0, st.dec1);
  let tvl = 0;
  for (const g of segments(st, ticks)) {
    const [a0, a1] = amountsForLiquidity(st.sqrtPriceX96, g.lo, g.hi, g.L);
    tvl += (Number(a0) / 10 ** st.dec0) * p + Number(a1) / 10 ** st.dec1;
  }
  return tvl;
}

type Props = {
  pool: Snapshot | null;
  ticks: TickInfo[] | null;
  failed: boolean;
  ageMin: number;
  sample?: boolean;
  /** Set when the page replays a recording: when it was taken, already formatted. */
  recordedAt?: string;
};

export default function Depth({ pool, ticks, failed, ageMin, sample, recordedAt }: Props) {
  const [size, setSize] = useState(200);
  const [sell, setSell] = useState(true);
  const calc = (usdSize: number, zeroForOne: boolean) =>
    pool && ticks ? impactFor(poolState(pool), ticks, pool.position, usdSize, zeroForOne) : null;
  const hero = useMemo(() => calc(200, true), [pool, ticks]);
  const slider = useMemo(() => calc(size, sell), [pool, ticks, size, sell]);
  const tvl = useMemo(() => (pool && ticks ? tvlUsd(pool, ticks) : 0), [pool, ticks]);
  const down = failed && !pool;
  const verb = sell ? 'Selling' : 'Buying';
  const result = slider
    ? pool?.position
      ? `${verb} ${usd(size)}: impact ${pct(slider.impactWithBps)} with our position, ${pct(slider.impactWithoutBps)} without.`
      : `${verb} ${usd(size)}: impact ${pct(slider.impactWithBps)}. Same with or without us until our first mint.`
    : down
      ? 'Impact needs chain data, which is unavailable right now.'
      : 'Waiting for pool data.';

  return (
    <section aria-labelledby="depth-h" className={s.stack}>
      <div className={ui.headRow}>
        <h2 id="depth-h" className={s.h2}>
          Pool depth and price impact
        </h2>
        {sample ? (
          <SampleTag />
        ) : (
          pool && (
            <span className={ui.stamp}>
              {recordedAt ? `Recorded ${recordedAt}` : `Updated ${ageMin} min ago`} · block{' '}
              {pool.block.toLocaleString('en-US')}
            </span>
          )
        )}
      </div>
      {down ? (
        <p>
          Chain data is unavailable right now. The page retries every 10 seconds; past hours stay in{' '}
          <a href="/history">Run history</a>.
        </p>
      ) : !hero ? (
        <div className={s.figs} aria-busy="true" aria-label="Loading">
          <div className={`${ui.panel} ${s.card}`}>
            <div className={s.skeleton} />
          </div>
          <div className={`${ui.panel} ${s.card}`}>
            <div className={s.skeleton} />
          </div>
        </div>
      ) : (
        <div className={s.stackTight}>
          <div className={s.figs}>
            <div className={`${ui.panel} ${s.card}`}>
              <span className={ui.figure}>{usd(hero.depthWithin2pct)}</span>
              <span className={ui.muted}>Pool depth within 2% of the price</span>
            </div>
            <div className={`${ui.panel} ${s.card}`}>
              <span className={ui.figure}>{pct(hero.impactWithBps)}</span>
              <span className={ui.muted}>
                {pool?.position
                  ? `Impact of a $200 sell with our position. ${pct(hero.impactWithoutBps)} without.`
                  : 'Impact of a $200 sell today. Same with or without us until our first mint.'}
              </span>
            </div>
          </div>
          {tvl > 0 && (
            <p>
              About {((hero.depthWithin2pct / tvl) * 100).toFixed(1)}% of this pool’s value is
              within 2% of the price.
              {pool?.position &&
                ` Our position is ${(hero.ourShareOfTvlBps / 100).toFixed(2)}% of the pool’s value.`}
            </p>
          )}
        </div>
      )}
      <details className={`${ui.details} ${s.try}`}>
        <summary>
          <Icon name="chevron" size="sm" />
          Try a trade size against the pool
        </summary>
        <div className={s.stack}>
          <div className={s.tryRow}>
            <div role="group" aria-label="Trade side" className={ui.segs}>
              <button
                type="button"
                className={ui.seg}
                aria-pressed={sell}
                disabled={!slider}
                onClick={() => setSell(true)}
              >
                Sell WBTC
              </button>
              <button
                type="button"
                className={ui.seg}
                aria-pressed={!sell}
                disabled={!slider}
                onClick={() => setSell(false)}
              >
                Buy WBTC
              </button>
            </div>
            <label className={s.size}>
              <span>
                Trade size: <span className={ui.mono}>{usd(size)}</span>
              </span>
              <input
                className={s.range}
                type="range"
                min={10}
                max={2000}
                step={10}
                value={size}
                disabled={!slider}
                aria-valuetext={usd(size)}
                onChange={(e) => setSize(Number(e.target.value))}
              />
            </label>
          </div>
          <p className={s.result} aria-live="polite" data-testid="impact">
            {result}
          </p>
        </div>
      </details>
    </section>
  );
}

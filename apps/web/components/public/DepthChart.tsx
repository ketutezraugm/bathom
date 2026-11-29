'use client';

import { useMemo, useState } from 'react';
import {
  amountsForLiquidity,
  depthInBand,
  liquidityByPrice,
  segments,
  sqrtX96ToPrice,
} from '@bathom/meter';
import type { Snapshot, TickInfo } from '../../lib/data';
import { poolState } from '../../lib/impact-client';
import s from './DepthChart.module.css';

const W = 600,
  H = 160;
const usd = (n: number) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

export default function DepthChart({
  pool,
  ticks,
}: {
  pool: Snapshot | null;
  ticks: TickInfo[] | null;
}) {
  const [withUs, setWithUs] = useState(true);
  const d = useMemo(() => {
    if (!pool || !ticks) return null;
    const st = poolState(pool);
    const p = sqrtX96ToPrice(st.sqrtPriceX96, st.dec0, st.dec1);
    const buckets = liquidityByPrice(st, ticks, pool.position);
    let tvl = 0;
    for (const g of segments(st, ticks)) {
      const [a0, a1] = amountsForLiquidity(st.sqrtPriceX96, g.lo, g.hi, g.L);
      tvl += (Number(a0) / 10 ** st.dec0) * p + Number(a1) / 10 ** st.dec1;
    }
    const near = depthInBand(st, ticks, p, 200).usd;
    const max = Math.max(...buckets.map((b) => b.usd), 1);
    return {
      buckets,
      max,
      price: p,
      lo: buckets[0]?.priceLo ?? p,
      hi: buckets.at(-1)?.priceHi ?? p,
      share: tvl > 0 ? (near / tvl) * 100 : 0,
    };
  }, [pool, ticks]);

  if (!d)
    return <div className={s.skeleton} aria-busy="true" aria-label="Loading liquidity chart" />;

  const { buckets, max, share } = d;
  const hasOurs = buckets.some((b) => b.ourUsd > 0);
  const bw = W / buckets.length;
  const y = (v: number) => (v / max) * H;
  const ourTotal = buckets.reduce((a, b) => a + b.ourUsd, 0);
  const summary = `Pool value by price, within 10% of ${usd(d.price)}. About ${share.toFixed(1)}% of the value is within 2% of the price. ${
    hasOurs ? `Our position holds ${usd(ourTotal)} of it.` : 'Our position is not in range.'
  }`;

  return (
    <div>
      <div className={s.row}>
        <button
          type="button"
          className={s.toggle}
          aria-pressed={withUs}
          onClick={() => setWithUs(true)}
        >
          With our position
        </button>
        <button
          type="button"
          className={s.toggle}
          aria-pressed={!withUs}
          onClick={() => setWithUs(false)}
        >
          Without
        </button>
      </div>
      <svg className={s.chart} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary}>
        {buckets.map((b, i) => {
          const base = b.usd - b.ourUsd; // "without" drops our slice but keeps the scale
          return (
            <g key={i}>
              <rect
                className={s.base}
                x={i * bw}
                width={bw * 0.9}
                y={H - y(base) - (withUs ? y(b.ourUsd) : 0)}
                height={y(base)}
              />
              {withUs && b.ourUsd > 0 && (
                <rect
                  className={s.ours}
                  x={i * bw}
                  width={bw * 0.9}
                  y={H - y(b.ourUsd)}
                  height={y(b.ourUsd)}
                />
              )}
            </g>
          );
        })}
      </svg>
      <div className={s.axis} aria-hidden="true">
        <span>{usd(d.lo)}</span>
        <span>{usd(d.price)}</span>
        <span>{usd(d.hi)}</span>
      </div>
      <p className={s.legend}>
        <span className={s.keyBase} /> Other liquidity <span className={s.keyOurs} /> Our position
      </p>
      <p>About {share.toFixed(1)}% of this pool&apos;s value is within 2% of the price.</p>
      {!hasOurs && <p className={s.note}>Our position is not deployed yet, so both views match.</p>}
    </div>
  );
}

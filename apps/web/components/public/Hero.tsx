import { sqrtRatioAtTick, sqrtX96ToPrice } from '@bathom/meter';
import { z } from 'zod';
import type { Report, Snapshot } from '../../lib/data';
import SampleTag from './SampleTag';
import { Term } from '../Glossary';
import ui from '../ui.module.css';
import { hourRange, num, paymentWords, usd, usdc } from './format';
import s from './public.module.css';

const HealthSchema = z.object({
  heartbeats: z.object({ 'mm-agent': z.number().nullable(), 'pay-agent': z.number().nullable() }),
});
export type Health = z.output<typeof HealthSchema>;

export async function fetchHealth() {
  const res = await fetch('/health');
  if (!res.ok) throw new Error(`/health: ${res.status}`);
  return HealthSchema.parse(await res.json());
}

const ago = (sec: number) => (sec < 90 ? `${sec} s ago` : `${Math.round(sec / 60)} min ago`);
const bandPrice = (tick: number) => usd(sqrtX96ToPrice(sqrtRatioAtTick(tick), 8, 6));

type Props = {
  pool: Snapshot | null;
  poolFailed: boolean;
  reports: Report[] | null;
  reportsFailed: boolean;
  health: Health | null;
  sample?: boolean;
};

export default function Hero({ pool, poolFailed, reports, reportsFailed, health, sample }: Props) {
  const last = reports?.[0];
  const fig = last
    ? `${num(last.blocks_in_band)} / ${num(last.blocks_total)}`
    : pool && !pool.position
      ? '0 / 1,800'
      : poolFailed && !pool
        ? 'Unavailable'
        : '– / 1,800';
  const note =
    poolFailed && !pool
      ? 'Chain data is unavailable right now.'
      : !reports
        ? reportsFailed
          ? 'Reports are unavailable right now.'
          : 'Loading the last full hour.'
        : last
          ? `blocks ${last.payment?.status === 'payment-safe' ? 'paid for' : 'held'} in the last full hour (${hourRange(last.hour_start).slice(0, 5)} UTC): owed ${usdc(last.owed_usd_micros)} USDC. ${paymentWords(last.payment)}`
          : pool && !pool.position
            ? 'blocks paid for so far: no position yet, so nothing is owed.'
            : 'No hour metered yet. The first report lands at the top of the hour.';

  const hb = health?.heartbeats;
  const seen = (n: number | null, yes: string, no: string) =>
    n === null ? no : `${yes} ${ago(n)}`;
  const status = [
    pool?.position
      ? {
          on: true,
          text: `Position ${bandPrice(pool.position.tickLower)}–${bandPrice(pool.position.tickUpper)} per WBTC`,
        }
      : {
          on: false,
          text: pool
            ? 'Position not deployed yet'
            : poolFailed
              ? 'Position unknown'
              : 'Checking the agents...',
        },
    ...(hb
      ? [
          {
            on: false,
            text: `${seen(hb['mm-agent'], 'Market maker seen', 'Market maker not seen yet')}; ${seen(hb['pay-agent'], 'payment agent ran', 'payment agent has not run yet')} (runs hourly)`,
          },
        ]
      : []),
  ];

  return (
    <div className={s.hero}>
      <div className={s.heroText}>
        <h1 className={s.h1}>Liquidity for HSKSwap, paid for by the block it was there.</h1>
        <p className={`${ui.muted} ${s.lead}`}>
          Your payment agent pays only for the blocks where our WBTC/USDT liquidity sat within 2% of
          the price. Our agent aims tighter, about 1% either side of the pool’s{' '}
          <Term>30-minute average price</Term>.
        </p>
        <p className={s.proof}>
          <span className={s.proofFig}>{fig}</span>
          <span className={s.proofNote}>{note}</span>
          {sample && <SampleTag />}
        </p>
        <div className={s.actions}>
          <a className={`${ui.primary} ${ui.large}`} href="#reports">
            See what was paid, hour by hour
          </a>
          <a className={`${ui.outline} ${ui.large}`} href="#how">
            How it works
          </a>
        </div>
        <p className={`${ui.mono} ${ui.muted} ${s.status}`}>
          {status.map((x) => (
            <span key={x.text}>
              <span className={x.on ? s.dotOn : s.dot} aria-hidden="true" />
              {x.text}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}

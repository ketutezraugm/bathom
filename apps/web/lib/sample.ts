import { sqrtRatioAtTick } from '@bathom/meter';
import type { FeedItem, Report, Snapshot, TickInfo } from './data';

// D31/T41: one made-up hour that looks like a recording. Hashes and UIDs are patterned fakes, so
// rows built from this fixture render them as text, never as explorer links.
const TICK = 64048;
const LOWER = 63960; // band of 3 tick spacings, about 0.9% either side of TICK
const UPPER = 64140;
const L_OURS = 1_100_000_000n;
const L_FULL = 1_000_000_000n;
const L_WIDE = 10_000_000_000n;
const WIDE = [63000, 65100] as const;

const fake = (n: number) =>
  `0x${(Math.imul(n, 2654435761) >>> 0).toString(16).padStart(8, '0').repeat(8)}`;
const hourStart = (h: number) => new Date(Date.UTC(2026, 11, 1, h)).toISOString();

const snapshot = (now: Date): Snapshot => ({
  block: 4_812_330n,
  sqrtPriceX96: sqrtRatioAtTick(TICK),
  tick: TICK,
  liquidity: L_FULL + L_WIDE + L_OURS,
  referenceTick: TICK,
  vault: { tokenId: 1n, paused: false },
  position: { tickLower: LOWER, tickUpper: UPPER, liquidity: L_OURS },
  apro: null,
  stale: false,
  asOf: now.toISOString(),
});

// Includes our position, as the live tick map does.
const ticks: TickInfo[] = [
  { tick: -887220, liquidityNet: L_FULL },
  { tick: WIDE[0], liquidityNet: L_WIDE },
  { tick: LOWER, liquidityNet: L_OURS },
  { tick: UPPER, liquidityNet: -L_OURS },
  { tick: WIDE[1], liquidityNet: -L_WIDE },
  { tick: 887220, liquidityNet: -L_FULL },
];

// 24 hours, newest first; hours 13, 12, 11 and 10 match the Home canvas.
const reports: Report[] = Array.from({ length: 24 }, (_, i): Report => {
  const h = 13 - i; // negative hours roll into the previous day
  const paused = h === 11;
  const blocks =
    ({ 13: 1800, 12: 1744, 10: 1620, 9: 1692 } as Record<number, number>)[h] ??
    1692 + ((i * 37) % 109);
  const inBand = paused ? 0 : blocks;
  const status = paused ? 'skipped_zero' : h === 13 ? 'paused_for_owner' : 'payment-safe';
  return {
    hour_start: hourStart(h),
    blocks_in_band: inBand,
    blocks_total: 1800,
    owed_usd_micros: Math.round((inBand / 1800) * 1e6),
    meter_uid: paused ? null : fake(100 + i),
    payment: {
      status,
      hsp_tx_hash: status === 'payment-safe' ? fake(200 + i) : null,
      stage: status === 'payment-safe' ? 'settled' : 'none',
    },
  };
});

const feed: FeedItem[] = [
  [
    1,
    '2026-12-01T13:52:10Z',
    'recentre',
    'Recentred to $59,925–$61,013 per WBTC. The 30-minute average moved 0.6%.',
    'confirmed',
  ],
  [
    2,
    '2026-12-01T13:40:05Z',
    'swaps paused',
    'Pool price is 1.6% off its 30-minute average; the limit is 1.5%. Swaps paused until it settles.',
    'skipped',
  ],
  [3, '2026-12-01T11:58:20Z', 'resume', 'Owner resumed the vault.', 'confirmed'],
  [4, '2026-12-01T11:02:00Z', 'pause', 'Owner paused the vault.', 'confirmed'],
  [
    5,
    '2026-12-01T10:47:31Z',
    'refused',
    'Range 5% wide. Mandate limit is 4%. The vault rejected it.',
    'refused',
  ],
  [
    6,
    '2026-11-30T14:05:12Z',
    'mint',
    'Opened the first position at $59,925–$61,013 per WBTC.',
    'confirmed',
  ],
].map(([id, ts, kind, reason, status]) => ({
  id: id as number,
  ts: ts as string,
  kind: kind as string,
  reason: reason as string,
  status: status as string,
  tx_hash: status === 'skipped' ? null : fake(id as number),
}));

/** The recorded hour served at /api/demo/hour; T40 replaces it with a real recording. */
export const recordedHour = (now = new Date()) => ({
  snapshot: snapshot(now),
  ticks,
  feed,
  reports,
});
export type RecordedHour = ReturnType<typeof recordedHour>;

/** Which sections fall back to the sample: those with no live rows yet (null = still loading). */
export function sampleSections(
  live: { position: unknown; reports: unknown[] | null; feed: unknown[] | null },
  demo: boolean,
) {
  return {
    depth: demo || live.position === null,
    reports: demo || (!!live.reports && !live.reports.length),
    feed: demo || (!!live.feed && !live.feed.length),
  };
}

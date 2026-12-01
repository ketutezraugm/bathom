import { z } from 'zod';
import type { Position, TickInfo } from '@bathom/meter';

// Routes send bigints as decimal strings.
const big = z.string().transform((s) => BigInt(s));

const SnapshotSchema = z.object({
  block: big,
  sqrtPriceX96: big,
  tick: z.number(),
  liquidity: big,
  referenceTick: z.number().nullable(),
  vault: z.object({ tokenId: big, paused: z.boolean() }).nullable(),
  position: z.object({ tickLower: z.number(), tickUpper: z.number(), liquidity: big }).nullable(),
  apro: z.object({ answer: big, updatedAt: big }).nullable(),
  stale: z.boolean(),
  asOf: z.iso.datetime(),
});

const TicksSchema = z.array(z.object({ tick: z.number(), liquidityNet: big }));

const FeedSchema = z.array(
  z.object({
    id: z.number(),
    ts: z.string(),
    kind: z.string(),
    reason: z.string(),
    tx_hash: z.string().nullable(),
    status: z.string(),
  }),
);

const ReportsSchema = z.array(
  z.object({
    hour_start: z.string(),
    blocks_in_band: z.number(),
    blocks_total: z.number(),
    owed_usd_micros: z.union([z.number(), z.string()]).transform(Number),
    meter_uid: z.string().nullable(),
    payment: z
      .object({ status: z.string(), hsp_tx_hash: z.string().nullable(), stage: z.string() })
      .nullable(),
  }),
);

async function get<S extends z.ZodType>(path: string, schema: S): Promise<z.output<S>> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return schema.parse(await res.json());
}

export type Snapshot = z.output<typeof SnapshotSchema>;
export type FeedItem = z.output<typeof FeedSchema>[number];
export type Report = z.output<typeof ReportsSchema>[number];
export type { Position, TickInfo };

export const fetchSnapshot = () => get('/api/snapshot', SnapshotSchema);
export const fetchTicks = () => get('/api/ticks', TicksSchema);
export const fetchFeed = () => get('/api/feed', FeedSchema);
export const fetchReports = () => get('/api/reports', ReportsSchema);

const levels = z.array(
  z.array(z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4)])),
);
const HistorySchema = z.object({
  columns: levels,
  without: levels,
  from: z.iso.datetime(),
  to: z.iso.datetime(),
  priceNow: z.number(),
  hasBand: z.boolean(),
});

export type History = z.output<typeof HistorySchema>;
export const fetchHistory = () => get('/api/history', HistorySchema);

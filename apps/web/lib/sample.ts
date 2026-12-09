import { FeedSchema, ReportsSchema, SnapshotSchema, TicksSchema } from './data';
import run from './recorded-run.json';

// The page's data frozen at one mainnet block of the live run (scripts/record-run.ts).
// Every hash in it is real, so sections built from it link to the explorer.
export const recordedRun = () => ({
  snapshot: SnapshotSchema.parse(run.snapshot),
  ticks: TicksSchema.parse(run.ticks),
  feed: FeedSchema.parse(run.feed),
  reports: ReportsSchema.parse(run.reports),
});
export type RecordedRun = ReturnType<typeof recordedRun>;

/** Which sections fall back to the recording: those with no live rows yet (null = still loading). */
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

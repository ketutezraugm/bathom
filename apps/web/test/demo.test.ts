import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '../app/api/demo/hour/route';
import { fetchFeed, fetchReports, fetchSnapshot, fetchTicks } from '../lib/data';
import { sampleSections } from '../lib/sample';

afterEach(() => vi.unstubAllGlobals().unstubAllEnvs());

describe('demo mode', () => {
  it('serves every section from the recorded hour and touches no other URL', async () => {
    vi.stubEnv('NEXT_PUBLIC_DEMO_MODE_DEFAULT', '1');
    vi.stubGlobal('fetch', async (url: string) =>
      url === '/api/demo/hour' ? GET() : Promise.reject(new Error(`unexpected fetch ${url}`)),
    );
    const [snap, ticks, feed, reports] = await Promise.all([
      fetchSnapshot(),
      fetchTicks(),
      fetchFeed(),
      fetchReports(),
    ]);
    expect(snap.position).toMatchObject({ tickLower: 63960, tickUpper: 64140 });
    expect(ticks.length).toBeGreaterThan(0);
    expect(feed.length).toBeGreaterThanOrEqual(4);
    expect(reports).toHaveLength(24);
    expect(reports.map((r) => r.payment?.status)).toContain('skipped_zero');
    expect(reports.map((r) => r.payment?.status)).toContain('paused_for_owner');
  });
});

describe('sampleSections', () => {
  it('falls back per section only when live has no rows; loading is not sample', () => {
    const live = { position: null, reports: [], feed: [1] };
    expect(sampleSections(live, false)).toEqual({ depth: true, reports: true, feed: false });
    expect(sampleSections({ position: {}, reports: [1], feed: [1] }, false)).toEqual({
      depth: false,
      reports: false,
      feed: false,
    });
    expect(sampleSections({ position: undefined, reports: null, feed: null }, false)).toEqual({
      depth: false,
      reports: false,
      feed: false,
    });
    expect(sampleSections({ position: {}, reports: [1], feed: [1] }, true)).toEqual({
      depth: true,
      reports: true,
      feed: true,
    });
  });
});

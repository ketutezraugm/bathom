import Header from '../../components/Header';
import { db } from '../../lib/supabase';
import HistoryView, { type Row } from './HistoryView';
import s from './history.module.css';

export const dynamic = 'force-dynamic';

const HOURS = 168;
const hourOf = (iso: string) => Math.floor(Date.parse(iso) / 3.6e6);

export default async function History() {
  const sb = db();
  const now = Date.now();
  const since = new Date(now - HOURS * 3.6e6).toISOString();
  // Seed rows (source != 'live') are demo-only, as on the public page.
  const [rollups, reports, pays, actions] = await Promise.all([
    sb
      .from('hourly_rollup')
      .select('hour_start,blocks_in_band,blocks_total')
      .eq('source', 'live')
      .gte('hour_start', since)
      .order('hour_start', { ascending: false }),
    sb
      .from('hour_reports')
      .select('hour_start,owed_usd_micros,meter_uid')
      .eq('source', 'live')
      .gte('hour_start', since),
    sb
      .from('payments_public')
      .select('hour_start,status,hsp_tx_hash')
      .eq('source', 'live')
      .gte('hour_start', since)
      .order('updated'), // an hour can have rows under two terms; the Map keeps the latest
    sb
      .from('actions')
      .select('ts,kind,tx_hash')
      .eq('source', 'live')
      .in('kind', ['recentre', 'pause'])
      .gte('ts', since),
  ]);

  const failed = [rollups, reports, pays, actions].some((r) => r.error);
  if (failed || !rollups.data || !reports.data || !pays.data || !actions.data)
    return (
      <>
        <Header />
        <main id="main" className={s.main}>
          <div className={s.title}>
            <h1>Run history</h1>
          </div>
          <p role="alert" className={s.alert}>
            Run history is unavailable right now. Reload the page to try again; each hour’s record
            is also on EAS.
          </p>
        </main>
      </>
    );

  const report = new Map(reports.data.map((r) => [hourOf(r.hour_start), r]));
  const pay = new Map(pays.data.map((p) => [hourOf(p.hour_start), p]));
  const rows: Row[] = rollups.data.map((r) => {
    const h = hourOf(r.hour_start);
    const rep = report.get(h);
    const p = pay.get(h);
    return {
      hour: new Date(r.hour_start).toISOString(),
      inBand: r.blocks_in_band,
      total: r.blocks_total,
      open: h === hourOf(new Date(now).toISOString()),
      owedMicros: rep ? String(rep.owed_usd_micros) : null,
      pay: p ? { status: p.status, hash: p.hsp_tx_hash } : null,
      eas: rep?.meter_uid ?? null,
      acts: actions.data
        .filter((a) => hourOf(a.ts) === h)
        .map((a) => ({ kind: a.kind as 'recentre' | 'pause', tx: a.tx_hash })),
    };
  });

  return (
    <>
      <Header />
      <main id="main" className={s.main}>
        <HistoryView rows={rows} now={now} />
      </main>
    </>
  );
}

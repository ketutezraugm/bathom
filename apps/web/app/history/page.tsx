import { db, must } from '../../lib/supabase';
import s from './history.module.css';

export const dynamic = 'force-dynamic';

const HOURS = 48;
const tx = (h: string) => `https://hsk.blockscout.com/tx/${h}`;
const short = (h: string) => h.slice(0, 10);
const hourOf = (iso: string) => Math.floor(Date.parse(iso) / 3.6e6);

export default async function History() {
  const sb = db();
  const since = new Date(Date.now() - HOURS * 3.6e6).toISOString();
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
  const rows = must(rollups);
  const report = new Map(must(reports).map((r) => [hourOf(r.hour_start), r]));
  const pay = new Map(must(pays).map((p) => [hourOf(p.hour_start), p]));
  const acts = must(actions);

  return (
    <main>
      <h1>Run history</h1>
      <p className={s.muted}>
        Last {HOURS} hours, one row per hour. Owed is what the meter charged for blocks in band. HSP
        runs on the QA testnet.
      </p>
      {!rows.length ? (
        <p>No hours have been recorded yet.</p>
      ) : (
        <div className={s.wrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Hour (UTC)</th>
                <th className={s.num}>In band</th>
                <th className={s.num}>Owed</th>
                <th>Payment</th>
                <th>Attestation</th>
                <th>Recentres</th>
                <th>Pauses</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const h = hourOf(r.hour_start);
                const rep = report.get(h);
                const p = pay.get(h);
                const mine = acts.filter((a) => hourOf(a.ts) === h);
                return (
                  <tr key={r.hour_start}>
                    <td>{new Date(r.hour_start).toISOString().slice(0, 16).replace('T', ' ')}</td>
                    <td className={s.num}>
                      {r.blocks_in_band} / {r.blocks_total}
                    </td>
                    <td className={s.num}>
                      {rep ? `$${(Number(rep.owed_usd_micros) / 1e6).toFixed(2)}` : 'pending'}
                    </td>
                    {/* HSP settles on its QA testnet, not chain 177, so the hash is not a mainnet link. */}
                    <td className={s.mono}>
                      {p?.status ?? 'none'} {p?.hsp_tx_hash && short(p.hsp_tx_hash)}
                    </td>
                    {/* EAS explorer URL is unverified, so the UID is shown, not linked. */}
                    <td className={s.mono}>{rep?.meter_uid ? short(rep.meter_uid) : 'pending'}</td>
                    {(['recentre', 'pause'] as const).map((kind) => {
                      const ofKind = mine.filter((a) => a.kind === kind);
                      return (
                        <td key={kind} className={s.mono}>
                          {ofKind.length}{' '}
                          {ofKind.map(
                            (a) =>
                              a.tx_hash && (
                                <a key={a.tx_hash} href={tx(a.tx_hash)}>
                                  {short(a.tx_hash)}{' '}
                                </a>
                              ),
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

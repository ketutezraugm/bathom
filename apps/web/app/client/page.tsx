import type { Address, Hex } from 'viem';
import Held from '../../components/client/Held';
import s from '../../components/client/client.module.css';
import { db, must } from '../../lib/supabase';

export const dynamic = 'force-dynamic';

const usdc = (n: number | string) => Number(n).toFixed(2);
const fromMicros = (m: string) => usdc(Number(BigInt(m)) / 1e6);

export default async function Client() {
  const sb = db();
  const mandate = must(
    await sb
      .from('client_mandate')
      .select(
        'owner,max_usd_per_hour,max_usd_per_day,payee_allowlist,pinned_terms_hash,valid_until',
      )
      .order('id', { ascending: false })
      .limit(1)
      .maybeSingle(),
  );
  const payments = must(
    await sb
      .from('payments_public')
      .select('hour_start,terms_hash,status,status_reason')
      .order('hour_start', { ascending: false })
      .limit(24),
  );
  const held = payments.filter((p) => p.status === 'paused_for_owner');
  const reports = must(
    await sb
      .from('hour_reports')
      .select('hour_start,owed_usd_micros')
      .in(
        'hour_start',
        held.map((p) => p.hour_start),
      ),
  );
  const owed = new Map(reports.map((r) => [Date.parse(r.hour_start), String(r.owed_usd_micros)]));

  return (
    <main>
      <h1>Client console</h1>
      <p className={s.muted}>QA testnet payments. The mandate owner signs every cap change.</p>
      <div className={s.grid}>
        <section className={s.card}>
          <h2>Mandate</h2>
          <div>Hourly cap {usdc(mandate.max_usd_per_hour)} USDC</div>
          <div>Daily cap {usdc(mandate.max_usd_per_day)} USDC</div>
          <div className={s.mono}>Payees {(mandate.payee_allowlist as string[]).join(', ')}</div>
          <div className={s.mono}>Terms {mandate.pinned_terms_hash}</div>
          <div className={s.muted}>Valid until {new Date(mandate.valid_until).toISOString()}</div>
        </section>

        <section className={s.grid}>
          <h2>Held hours</h2>
          {held.length === 0 && <div className={s.muted}>No hour is waiting for the owner.</div>}
          {held.map((p) => {
            const micros = owed.get(Date.parse(p.hour_start));
            if (!micros) return null;
            const hourStart = new Date(p.hour_start).toISOString();
            const line =
              p.status_reason === 'hour_cap'
                ? `Owed ${fromMicros(micros)} USDC. Hourly cap is ${usdc(mandate.max_usd_per_hour)}. Payment paused until the owner approves.`
                : `Owed ${fromMicros(micros)} USDC. Payment paused until the owner approves (${p.status_reason ?? 'rule unknown'}).`;
            return (
              <Held
                key={hourStart}
                hourStart={hourStart}
                termsHash={p.terms_hash as Hex}
                owedMicros={micros}
                owner={mandate.owner as Address}
                line={line}
              />
            );
          })}
        </section>

        <section className={s.card}>
          <h2>Recent payments</h2>
          {payments.length === 0 && <div className={s.muted}>No payments yet.</div>}
          {payments.map((p) => (
            <div key={p.hour_start} className={s.row}>
              <span className={s.mono}>{new Date(p.hour_start).toISOString()}</span>
              <span>{p.status}</span>
              <span className={s.muted}>QA testnet</span>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}

import type { Address, Hex } from 'viem';
import CopyHash from '../../components/CopyHash';
import { Glossary, Term } from '../../components/Glossary';
import Header from '../../components/Header';
import Held from '../../components/client/Held';
import s from '../../components/client/client.module.css';
import ui from '../../components/ui.module.css';
import { db, must } from '../../lib/supabase';

export const dynamic = 'force-dynamic';

const usdc = (n: number | string) => Number(n).toFixed(2);
const fromMicros = (m: string) => usdc(Number(BigInt(m)) / 1e6);
const stamp = (iso: string) => `${new Date(iso).toISOString().slice(0, 16).replace('T', ' ')} UTC`;
const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const day = (iso: string) => new Date(iso).toISOString().slice(0, 10);

const words: Record<string, string> = {
  paused_for_owner: 'Waiting for owner approval',
  approved_by_owner: 'Approved, pays at the next run',
  skipped_zero: 'Nothing owed',
  'payment-failed': 'HSP did not confirm the payment',
};

export default async function Client() {
  const sb = db();
  const { data: mandate, error } = await sb
    .from('client_mandate')
    .select('owner,max_usd_per_hour,max_usd_per_day,payee_allowlist,pinned_terms_hash,valid_until')
    .order('id', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  const payments = must(
    await sb
      .from('payments_public')
      .select('hour_start,terms_hash,status,status_reason,hsp_tx_hash,updated')
      .order('hour_start', { ascending: false })
      .limit(24),
  );
  const reports = must(
    await sb
      .from('hour_reports')
      .select('hour_start,owed_usd_micros')
      .in(
        'hour_start',
        payments.map((p) => p.hour_start),
      ),
  );
  const owed = new Map(reports.map((r) => [Date.parse(r.hour_start), String(r.owed_usd_micros)]));
  // An hour can have rows under two terms; keep the latest per hour.
  const latest = new Map<number, (typeof payments)[number]>();
  for (const p of payments) {
    const k = Date.parse(p.hour_start);
    const prior = latest.get(k);
    if (!prior || p.updated > prior.updated) latest.set(k, p);
  }
  const rows = [...latest.values()].sort((a, b) => b.hour_start.localeCompare(a.hour_start));
  const nextRun = stamp(new Date(Math.floor(Date.now() / 3.6e6 + 1) * 3.6e6).toISOString()).slice(
    11,
  );
  const now = new Date().toISOString();
  const paidToday = rows
    .filter((p) => p.status === 'payment-safe' && day(p.hour_start) === day(now))
    .reduce((sum, p) => sum + Number(owed.get(Date.parse(p.hour_start)) ?? 0) / 1e6, 0);

  const title = (
    <div className={s.title}>
      <h1>Client</h1>
      <p className={ui.muted}>
        What the client’s payment agent may pay, and what it paid. Payments run on the HSP QA
        testnet. Next hourly run about {nextRun}.
      </p>
    </div>
  );

  if (!mandate)
    return (
      <>
        <Header />
        <main id="main" className={s.main}>
          {title}
          <p className={s.lead}>
            No client mandate yet. The client owner signs one once the terms are published.
          </p>
        </main>
      </>
    );

  const hourCap = Number(mandate.max_usd_per_hour);
  const dayCap = Number(mandate.max_usd_per_day);
  const payees = mandate.payee_allowlist as string[];
  const held = rows.flatMap((p) => {
    const micros = owed.get(Date.parse(p.hour_start));
    return p.status === 'paused_for_owner' && micros ? [{ p, micros }] : [];
  });
  const failed = rows[0]?.status === 'payment-failed' ? rows[0] : null;

  return (
    <>
      <Header />
      <main id="main" className={s.main}>
        {title}
        {failed && (
          <p role="alert" className={s.alert}>
            HSP did not confirm the {stamp(failed.hour_start).slice(11)} payment. The payment agent
            retries at the {nextRun} run with the same reference, so it cannot pay twice.
          </p>
        )}
        <div className={s.cols}>
          <section aria-labelledby="m-h" className={ui.panel}>
            <h2 id="m-h">Mandate</h2>
            <dl className={s.dl}>
              <dt>
                <Term>Hourly cap</Term>
              </dt>
              <dd className={ui.mono}>{usdc(hourCap)} USDC</dd>
              <dt>Daily cap</dt>
              <dd className={ui.mono}>{usdc(dayCap)} USDC</dd>
              <dt>Pays only</dt>
              <dd>
                {payees.map((a) => (
                  <CopyHash key={a} value={a} label="the payee address" />
                ))}
              </dd>
              <dt>
                <Term>Terms hash</Term>
              </dt>
              <dd>
                <CopyHash value={mandate.pinned_terms_hash} label="the terms hash" />
              </dd>
              <dt>Valid until</dt>
              <dd className={ui.mono}>{stamp(mandate.valid_until)}</dd>
            </dl>
            <div className={s.meter}>
              <div className={s.meterHead}>
                <span className={s.strong}>Paid today (UTC)</span>
                <span className={`${ui.mono} ${ui.muted}`}>
                  {usdc(paidToday)} of {usdc(dayCap)} USDC
                </span>
              </div>
              <div
                className={s.bar}
                role="img"
                aria-label={`${Math.round((paidToday / dayCap) * 100)}% of the daily cap paid today`}
              >
                <div
                  className={s.fill}
                  style={{ transform: `scaleX(${Math.min(1, paidToday / dayCap)})` }}
                />
              </div>
            </div>
            <p className={`${ui.muted} ${s.small}`}>
              The payment agent pays only inside these caps; anything over them waits for the owner
              on this page. The terms hash pins the price per block both sides signed.
            </p>
          </section>

          <div className={s.right}>
            <section aria-labelledby="h-h" className={s.block}>
              <h2 id="h-h">Waiting for owner approval</h2>
              {held.length === 0 && <p className={ui.muted}>No hour is waiting for the owner.</p>}
              {held.map(({ p, micros }) => {
                const amount = fromMicros(micros);
                const over = Number(amount) - hourCap;
                const capHold = p.status_reason === 'hour_cap';
                const sameDay = day(p.hour_start) === day(now);
                return (
                  <Held
                    key={p.hour_start}
                    hourStart={new Date(p.hour_start).toISOString()}
                    termsHash={p.terms_hash as Hex}
                    owedMicros={micros}
                    owner={mandate.owner as Address}
                    payeeShort={short(payees[0] ?? '')}
                    amount={amount}
                    stamp={stamp(p.hour_start)}
                    line={
                      capHold
                        ? `Owed ${amount} USDC. Hourly cap is ${usdc(hourCap)}. Payment paused until the owner approves.`
                        : `Owed ${amount} USDC. Payment paused until the owner approves (${p.status_reason ?? 'rule unknown'}).`
                    }
                    over={
                      capHold && over > 0
                        ? `That is ${usdc(over)} USDC over the ${usdc(hourCap)} hourly cap, for this hour only.${sameDay ? ` Paid today would become ${usdc(paidToday + Number(amount))} of ${usdc(dayCap)} USDC.` : ''}`
                        : null
                    }
                  />
                );
              })}
            </section>

            <section aria-labelledby="p-h" className={s.block}>
              <h2 id="p-h">Recent payments</h2>
              <p className={`${ui.muted} ${s.small}`}>All payments run on the HSP QA testnet.</p>
              {rows.length === 0 ? (
                <p className={ui.muted}>No payments yet.</p>
              ) : (
                <div className={s.tableWrap}>
                  <table className={s.table}>
                    <thead>
                      <tr>
                        <th scope="col">Hour (UTC)</th>
                        <th scope="col">Status</th>
                        <th scope="col">HSP payment</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((p) => {
                        const micros = owed.get(Date.parse(p.hour_start));
                        const status =
                          p.status === 'payment-safe' && micros
                            ? `Paid ${fromMicros(micros)} USDC`
                            : (words[p.status] ?? p.status.replace(/[-_]/g, ' '));
                        return (
                          <tr key={p.hour_start}>
                            <td className={`${ui.mono} ${s.nowrap}`}>
                              {stamp(p.hour_start).slice(0, 16)}
                            </td>
                            <td>{status}</td>
                            <td>
                              {p.hsp_tx_hash && (
                                <CopyHash value={p.hsp_tx_hash} label="HSP payment" />
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </div>
        <Glossary
          items={[
            [
              'Hourly cap',
              'The most the payment agent pays for one hour without the owner’s approval.',
            ],
            [
              'Terms hash',
              'A fingerprint of the signed terms: price per block, pool and payee. Both sides can check it.',
            ],
            ['HSP', 'HashKey’s payment protocol. Payments here run on its QA testnet.'],
            [
              'Waiting for approval',
              'An hour that owes more than the cap. Nothing is paid until the owner approves it.',
            ],
          ]}
        />
      </main>
    </>
  );
}

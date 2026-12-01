'use client';

import { useState } from 'react';
import CopyHash from '../../components/CopyHash';
import { Glossary, Term } from '../../components/Glossary';
import ui from '../../components/ui.module.css';
import s from './history.module.css';

export type Row = {
  hour: string;
  inBand: number;
  total: number;
  open: boolean;
  owedMicros: string | null;
  pay: { status: string; hash: string | null } | null;
  eas: string | null;
  acts: { kind: 'recentre' | 'pause'; tx: string | null }[];
};

const RANGES = [
  ['24 h', 24, '24 hours'],
  ['48 h', 48, '48 hours'],
  ['7 days', 168, '7 days'],
] as const;
const tx = (h: string) => `https://hsk.blockscout.com/tx/${h}`;
const short = (h: string) => `${h.slice(0, 6)}…${h.slice(-4)}`;
const stamp = (iso: string) => new Date(iso).toISOString().slice(0, 16).replace('T', ' ');
const usdc = (m: string) => `${(Number(m) / 1e6).toFixed(2)} USDC`;
const label = { recentre: 'Recentre', pause: 'Pause' };

const payWords: Record<string, string> = {
  'payment-safe': 'Paid',
  paused_for_owner: 'Waiting for owner approval',
  approved_by_owner: 'Approved, pays at the next run',
  skipped_zero: 'Nothing owed',
  'payment-failed': 'HSP did not confirm the payment',
};
const payText = (r: Row) =>
  r.pay
    ? (payWords[r.pay.status] ?? r.pay.status.replace(/[-_]/g, ' '))
    : r.open
      ? 'Hour still open'
      : 'No payment yet';

const csvCell = (v: string | number) => `"${String(v).replaceAll('"', '""')}"`;

function download(rows: Row[]) {
  const head = [
    'Hour (UTC)',
    'Blocks counted',
    'Blocks total',
    'Owed (USDC)',
    'HSP payment',
    'Payment hash',
    'Attestation',
    'Agent actions',
  ];
  const body = rows.map((r) => [
    stamp(r.hour),
    r.inBand,
    r.total,
    r.owedMicros ? (Number(r.owedMicros) / 1e6).toFixed(2) : '',
    payText(r),
    r.pay?.hash ?? '',
    r.eas ?? '',
    r.acts.map((a) => `${label[a.kind]} ${a.tx ?? ''}`.trim()).join('; '),
  ]);
  const text = [head, ...body].map((l) => l.map(csvCell).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  a.download = 'history.csv';
  a.click();
  URL.revokeObjectURL(a.href);
}

/** `now` is fixed by the server so the range filter renders the same on both sides. */
export default function HistoryView({ rows, now }: { rows: Row[]; now: number }) {
  const [only, setOnly] = useState(false);
  const [range, setRange] = useState<(typeof RANGES)[number]>(RANGES[1]);
  const [q, setQ] = useState('');
  const [saved, setSaved] = useState(false);

  const needle = q.trim().toLowerCase();
  const shown = rows.filter(
    (r) =>
      Date.parse(r.hour) >= now - range[1] * 3.6e6 &&
      (!only || r.pay?.status !== 'payment-safe') &&
      (!needle ||
        [stamp(r.hour), r.pay?.hash, r.eas, ...r.acts.map((a) => a.tx)]
          .join(' ')
          .toLowerCase()
          .includes(needle)),
  );
  const inRange = rows.some((r) => Date.parse(r.hour) >= now - range[1] * 3.6e6);

  return (
    <>
      <div className={s.title}>
        <h1>Run history</h1>
        <p className={ui.muted}>
          Last {range[2]}, one row per hour. Owed is what the client’s meter charged for the{' '}
          <Term>blocks that counted</Term>. HSP runs on the QA testnet.
        </p>
      </div>

      {rows.length === 0 ? (
        <p className={s.lead}>No hours have been recorded yet.</p>
      ) : (
        <div className={s.block}>
          <div className={s.controls}>
            <button className={ui.seg} aria-pressed={only} onClick={() => setOnly(!only)}>
              Only hours not fully paid
            </button>
            <div role="group" aria-label="Time range" className={ui.segs}>
              {RANGES.map((g) => (
                <button
                  key={g[0]}
                  className={ui.seg}
                  aria-pressed={g === range}
                  onClick={() => setRange(g)}
                >
                  {g[0]}
                </button>
              ))}
            </div>
            <input
              className={s.find}
              type="search"
              aria-label="Find an hour or a payment, attestation or transaction hash"
              placeholder="Hour or hash"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <button
              className={ui.seg}
              disabled={shown.length === 0}
              onClick={() => {
                download(shown);
                setSaved(true);
                setTimeout(() => setSaved(false), 1500);
              }}
            >
              {saved ? 'Downloaded history.csv' : 'Download CSV'}
            </button>
          </div>
          {shown.length === 0 && (
            <p role="status">
              {needle ? (
                <>
                  No hours match “{q}”.{' '}
                  <button className={ui.seg} onClick={() => setQ('')}>
                    Clear search
                  </button>
                </>
              ) : inRange ? (
                'Every hour in this range is fully paid.'
              ) : (
                'No hours have been recorded in this range.'
              )}
            </p>
          )}
          {shown.length > 0 && (
            <>
              <p className={`${s.hint} ${ui.muted}`}>
                Scroll the table sideways for Owed, Payment and Attestation.
              </p>
              <div className={s.wrap}>
                <table className={s.table}>
                  <thead>
                    <tr>
                      <th scope="col">Hour, UTC</th>
                      <th scope="col" className={s.num}>
                        Blocks counted
                      </th>
                      <th scope="col" className={s.num}>
                        Owed
                      </th>
                      <th scope="col">HSP payment</th>
                      <th scope="col">Attestation</th>
                      <th scope="col">Agent actions</th>
                    </tr>
                  </thead>
                  <tbody className={ui.mono}>
                    {shown.map((r) => {
                      const id = `h-${stamp(r.hour).replace(/\D/g, '')}`;
                      return (
                        <tr key={r.hour} id={id} className={r.open ? s.pending : undefined}>
                          <td>
                            <a href={`#${id}`} aria-label={`Link to the ${stamp(r.hour)} UTC row`}>
                              {stamp(r.hour).slice(5)}
                            </a>
                          </td>
                          <td className={s.num} data-label="Blocks counted">
                            {r.inBand.toLocaleString('en-US')}
                            {r.open ? ' so far' : ` / ${r.total.toLocaleString('en-US')}`}
                          </td>
                          <td className={s.num} data-label="Owed">
                            {r.owedMicros ? usdc(r.owedMicros) : '—'}
                          </td>
                          <td className={s.wide} data-label="Payment">
                            {/* HSP settles on its QA testnet, not chain 177, so the hash is not a mainnet link. */}
                            {payText(r)}
                            {r.pay?.hash && <CopyHash value={r.pay.hash} label="HSP payment" />}
                          </td>
                          <td data-label="Attestation">
                            {/* EAS explorer URL is unverified, so the UID is copied, not linked. */}
                            {r.eas ? <CopyHash value={r.eas} label="EAS record" /> : '—'}
                          </td>
                          <td className={s.wide} data-label="Agent actions">
                            {r.acts.length === 0 && '—'}
                            {r.acts.map((a, i) => (
                              <span key={i}>
                                {label[a.kind]}
                                {a.tx && (
                                  <>
                                    {' '}
                                    <a className={s.nowrap} href={tx(a.tx)}>
                                      {short(a.tx)}
                                    </a>
                                  </>
                                )}
                                {i < r.acts.length - 1 && ', '}
                              </span>
                            ))}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
          <p className={`${ui.muted} ${s.note}`}>
            Payment hashes live on the HSP QA testnet, so they aren’t linked; recentre and pause
            hashes open on Blockscout.
          </p>
        </div>
      )}
      <Glossary
        items={[
          [
            'Blocks counted',
            'Blocks, out of about 1,800 an hour, where our liquidity sat in the pool within 2% of the price.',
          ],
          ['Owed', 'What the client’s meter charged for the blocks that counted.'],
          ['HSP payment', 'The payment reference on HashKey’s payment protocol (QA testnet).'],
          ['Attestation', 'The hour’s public record on EAS, the Ethereum Attestation Service.'],
        ]}
      />
    </>
  );
}

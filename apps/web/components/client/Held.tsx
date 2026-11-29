'use client';

import { useState } from 'react';
import type { Address, Hex } from 'viem';
import { approvalMessage } from '../../app/api/client/approve/message';
import { connect } from '../console/chat/wallet';
import s from './client.module.css';

type Props = {
  hourStart: string;
  termsHash: Hex;
  owedMicros: string;
  owner: Address;
  line: string;
};

// The server verifies the signer against the mandate owner; the check here only saves a wallet prompt.
export default function Held({ hourStart, termsHash, owedMicros, owner, line }: Props) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<'approved' | 'rejected' | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function approve() {
    setBusy(true);
    setError(null);
    try {
      const { client, account } = await connect();
      if (account.toLowerCase() !== owner.toLowerCase())
        throw new Error('The connected account is not the mandate owner.');
      const body = {
        hour_start: hourStart,
        terms_hash: termsHash,
        owed_micros: owedMicros,
        expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
      };
      const signature = await client.signMessage({ account, message: approvalMessage(body) });
      const res = await fetch('/api/client/approve', {
        method: 'POST',
        body: JSON.stringify({ ...body, signature }),
      });
      if (!res.ok) throw new Error(((await res.json()) as { error: string }).error);
      setDone('approved');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={s.card}>
      <div className={s.mono}>{hourStart}</div>
      <div>{line}</div>
      {done === 'approved' && (
        <div className={s.muted}>Approved. The next hourly run pays it once.</div>
      )}
      {done === 'rejected' && (
        <div className={s.muted}>Rejected. It stays paused and nothing is paid.</div>
      )}
      {!done && (
        <div className={s.row}>
          <button className={s.button} disabled={busy} aria-busy={busy} onClick={approve}>
            {busy ? 'Waiting for wallet...' : 'Approve'}
          </button>
          <button className={s.button} disabled={busy} onClick={() => setDone('rejected')}>
            Reject
          </button>
        </div>
      )}
      {error && (
        <div role="alert" className={s.muted}>
          {error}
        </div>
      )}
    </div>
  );
}

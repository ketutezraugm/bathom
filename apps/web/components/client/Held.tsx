'use client';

import { useState } from 'react';
import type { Address, Hex } from 'viem';
import { hashkey } from '@bathom/shared';
import { approvalMessage } from '../../app/api/client/approve/message';
import { connect } from '../console/chat/wallet';
import ui from '../ui.module.css';
import s from './client.module.css';

type Props = {
  hourStart: string;
  termsHash: Hex;
  owedMicros: string;
  owner: Address;
  payeeShort: string;
  amount: string;
  line: string;
  /** Overage sentence; null when the hold is not a cap overage. */
  over: string | null;
  stamp: string;
};

type Problem = { kind: 'error'; text: string } | { kind: 'network'; chainId: number };
const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

// The server verifies the signer against the mandate owner; the check here only saves a wallet prompt.
export default function Held({
  hourStart,
  termsHash,
  owedMicros,
  owner,
  payeeShort,
  amount,
  line,
  over,
  stamp,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<'approved' | 'rejected' | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);

  async function approve() {
    setBusy(true);
    setProblem(null);
    try {
      const { client, account } = await connect();
      const chainId = await client.getChainId();
      if (chainId !== hashkey.id) {
        setProblem({ kind: 'network', chainId });
        return;
      }
      if (account.toLowerCase() !== owner.toLowerCase()) {
        setProblem({
          kind: 'error',
          text: `The connected account (${short(account)}) is not the mandate owner. Switch to the owner account in your wallet and approve again.`,
        });
        return;
      }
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
      setProblem({ kind: 'error', text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function switchNetwork() {
    try {
      const { client } = await connect();
      await client.switchChain({ id: hashkey.id });
      setProblem(null);
    } catch (e) {
      setProblem({ kind: 'error', text: (e as Error).message });
    }
  }

  return (
    <article className={ui.panel}>
      <span className={`${ui.mono} ${ui.muted}`}>{stamp}</span>
      <p>{line}</p>
      {!done && (
        <>
          {over && <p className={s.strong}>{over}</p>}
          <p className={`${ui.muted} ${s.small}`}>
            Approving opens your wallet to sign a message; nothing is sent on chain. The payment
            agent then pays {payeeShort} once, at the next hourly run.
          </p>
          <div className={s.actions}>
            <button className={ui.primary} disabled={busy} aria-busy={busy} onClick={approve}>
              {busy ? (
                'Waiting for wallet...'
              ) : (
                <>
                  Approve {amount} USDC <span className={s.to}>to {payeeShort}</span>
                </>
              )}
            </button>
            <button className={ui.outline} disabled={busy} onClick={() => setDone('rejected')}>
              Reject
            </button>
          </div>
          {busy && (
            <p className={`${ui.muted} ${s.small}`}>
              To cancel, reject the request in your wallet.
            </p>
          )}
        </>
      )}
      {done === 'approved' && (
        <p role="status" className={s.strong}>
          Approved. The next hourly run pays it once.
        </p>
      )}
      {done === 'rejected' && (
        <div className={s.result}>
          <p role="status" className={s.strong}>
            Rejected. Nothing is paid. It stays on this page, so the owner can still approve it.
          </p>
          <button className={`${ui.outline} ${ui.small}`} onClick={() => setDone(null)}>
            Undo
          </button>
        </div>
      )}
      {problem?.kind === 'network' && (
        <div role="alert" className={s.result}>
          <p className={s.strong}>
            Your wallet is on chain {problem.chainId}. Approvals are signed on HashKey Chain (
            {hashkey.id}).
          </p>
          <button className={`${ui.outline} ${ui.small}`} onClick={switchNetwork}>
            Switch to HashKey Chain ({hashkey.id})
          </button>
        </div>
      )}
      {problem?.kind === 'error' && (
        <p role="alert" className={s.strong}>
          {problem.text}
        </p>
      )}
    </article>
  );
}

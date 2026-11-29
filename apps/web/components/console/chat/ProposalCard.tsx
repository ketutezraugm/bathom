'use client';
import type { Mandate } from '@bathom/shared';
import { useState } from 'react';
import type { Address } from 'viem';
import type { ProposeResult } from '../../../lib/chat/propose';
import { buildSetMandateCall } from '../../../lib/setMandateCall';
import styles from './chat.module.css';
import { diffText, mandateWith } from './diff';
import { connect, txUrl } from './wallet';

export type Proposal = ProposeResult & { proposalId?: number };
type Props = { proposal: Proposal; mandate: Mandate | null; vault: Address | null };

export default function ProposalCard({ proposal, mandate, vault }: Props) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [hash, setHash] = useState('');

  if (proposal.kind === 'refused')
    return (
      <article className={styles.card}>
        <h3>Refused</h3>
        <p>{proposal.reason}</p>
      </article>
    );

  async function act(verb: 'confirm' | 'reject') {
    setBusy(true);
    setStatus('');
    try {
      const res = await fetch(`/api/proposals/${proposal.proposalId}/${verb}`, { method: 'POST' });
      if (!res.ok) throw new Error(`${verb} failed (${res.status}).`);
      setStatus(
        verb === 'confirm' ? 'Confirmed. The agent picks it up at the next block.' : 'Rejected.',
      );
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function sign() {
    if (proposal.kind !== 'needs_owner_signature' || !mandate || !vault) return;
    setBusy(true);
    setStatus('');
    try {
      const { client, account } = await connect();
      const call = buildSetMandateCall(vault, mandateWith(mandate, proposal));
      setHash(await client.sendTransaction({ account, chain: client.chain, ...call }));
      setStatus('Sent. The console updates when the chain event lands.');
    } catch (e) {
      setStatus((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const width = mandate && proposal.param === 'band_width_ticks' ? mandate.maxWidthTicks : null;
  const owner = proposal.kind === 'needs_owner_signature';
  const noBase = owner && (!mandate || !vault);

  return (
    <article className={styles.card}>
      <h3>{proposal.param}</h3>
      <dl className={styles.grid}>
        <dt>Current</dt>
        <dd>{proposal.current}</dd>
        <dt>Proposed</dt>
        <dd>{proposal.proposed}</dd>
        <dt>Limit</dt>
        <dd>{width === null ? 'see note' : `${width} ticks`}</dd>
        <dt>Headroom</dt>
        <dd>{width === null ? 'see note' : `${width - proposal.proposed} ticks`}</dd>
      </dl>
      <p>{mandate ? diffText(proposal, mandate) : proposal.diff}</p>
      {owner ? (
        <button className={styles.button} onClick={sign} disabled={busy || noBase}>
          {busy ? 'Waiting for wallet...' : 'Needs owner wallet signature'}
        </button>
      ) : (
        <div className={styles.row}>
          <button
            className={styles.button}
            onClick={() => act('confirm')}
            disabled={busy || proposal.proposalId === undefined}
          >
            {busy ? 'Working...' : 'Confirm'}
          </button>
          <button
            className={styles.button}
            onClick={() => act('reject')}
            disabled={busy || proposal.proposalId === undefined}
          >
            Reject
          </button>
        </div>
      )}
      {noBase && <p className={styles.error}>The vault mandate could not be read.</p>}
      {status && <p role="status">{status}</p>}
      {hash && (
        <p>
          <a href={txUrl(hash)} target="_blank" rel="noreferrer">
            {hash}
          </a>
        </p>
      )}
    </article>
  );
}

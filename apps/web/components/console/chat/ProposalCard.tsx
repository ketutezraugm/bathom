'use client';
import type { Mandate } from '@bathom/shared';
import { useState, type KeyboardEvent } from 'react';
import type { Address } from 'viem';
import type { ProposeResult } from '../../../lib/chat/propose';
import { buildSetMandateCall } from '../../../lib/setMandateCall';
import CopyHash from '../../CopyHash';
import { Term } from '../../Glossary';
import ui from '../../ui.module.css';
import styles from './chat.module.css';
import { mandateWith } from './diff';
import { connect, short, txUrl } from './wallet';

export type Proposal = ProposeResult & { proposalId?: number };
type Props = {
  proposal: Proposal;
  mandate: Mandate | null;
  vault: Address | null;
  /** Called once the card is closed; carries the new width when a band change was confirmed. */
  onSettled: (confirmedWidth?: number) => void;
  onAsk: (text: string) => void;
};

const pm = (ticks: number) => `±${(ticks / 200).toFixed(1)}%`;
const label = (param: string) => {
  const s = param.replaceAll('_', ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export default function ProposalCard({ proposal, mandate, vault, onSettled, onAsk }: Props) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<'confirmed' | 'rejected' | 'sent' | null>(null);
  const [error, setError] = useState('');
  const [hash, setHash] = useState('');

  if (proposal.kind === 'refused') {
    // Width refusals are the ones with a widest-allowed answer; the mandate cap is that answer.
    const widest = proposal.reason.includes('hard ceiling') ? mandate?.maxWidthTicks : undefined;
    return (
      <article className={`${ui.panel} ${styles.card}`} aria-labelledby="pr-h">
        <h2 id="pr-h">Can&rsquo;t propose that</h2>
        <p>{proposal.reason} Nothing was proposed.</p>
        {widest !== undefined && (
          <button
            type="button"
            className={`${ui.outline} ${styles.self}`}
            onClick={() => onAsk(`Set the band width to ${widest} ticks.`)}
          >
            Propose {widest} ticks, the widest allowed
          </button>
        )}
      </article>
    );
  }

  const isWidth = proposal.param === 'band_width_ticks';
  const { proposed } = proposal;
  const owner = proposal.kind === 'needs_owner_signature';
  const limit = mandate?.maxWidthTicks;
  const noBase = owner && (!mandate || !vault);
  const open = result === null;

  async function act(verb: 'confirm' | 'reject') {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/proposals/${proposal.proposalId}/${verb}`, { method: 'POST' });
      if (!res.ok) throw new Error(`${verb} failed (${res.status}).`);
      setResult(verb === 'confirm' ? 'confirmed' : 'rejected');
      onSettled(
        verb === 'confirm' && isWidth && typeof proposed === 'number' ? proposed : undefined,
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function sign() {
    if (proposal.kind !== 'needs_owner_signature' || !mandate || !vault) return;
    setBusy(true);
    setError('');
    try {
      const { client, account } = await connect();
      const call = buildSetMandateCall(vault, mandateWith(mandate, proposal));
      setHash(await client.sendTransaction({ account, chain: client.chain, ...call }));
      setResult('sent');
      onSettled();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const canAct = !busy && open && !owner && proposal.proposalId !== undefined;
  const onKey = (e: KeyboardEvent) => {
    if (!canAct) return;
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void act('confirm');
    } else if (e.key === 'Escape') void act('reject');
  };

  const unit = isWidth ? ' ticks' : '';
  const title = isWidth ? (owner ? 'Width limit' : 'Band width') : label(proposal.param);
  // For an owner-signed width change the mandate cap is "current"; the band's own width is shown beside it.
  const shown = owner && isWidth ? (limit ?? null) : proposal.current;

  return (
    <article
      className={`${ui.panel} ${styles.card}`}
      aria-labelledby="pc-h"
      tabIndex={-1}
      onKeyDown={onKey}
    >
      <div className={ui.headRow}>
        <h2 id="pc-h">{title}</h2>
        {owner && (
          <span className={`${ui.muted} ${styles.small}`}>
            Mandate change · needs the owner wallet&rsquo;s signature
          </span>
        )}
      </div>
      <dl className={styles.kv}>
        <div>
          <dt>Current</dt>
          <dd>{shown === null ? 'unknown' : `${shown}${unit}`}</dd>
        </div>
        <div>
          <dt>Proposed</dt>
          <dd className={styles.strong}>
            {proposal.proposed}
            {unit}
          </dd>
        </div>
        {owner && isWidth ? (
          <>
            <div>
              <dt>Limit</dt>
              <dd>set by the owner</dd>
            </div>
            <div>
              <dt>Band now</dt>
              <dd>{proposal.current} ticks</dd>
            </div>
          </>
        ) : (
          isWidth &&
          limit !== undefined && (
            <>
              <div>
                <dt>Limit</dt>
                <dd>{limit} ticks</dd>
              </div>
              <div>
                <dt>
                  <Term>Headroom</Term> after
                </dt>
                <dd>{limit - proposal.proposed} ticks</dd>
              </div>
            </>
          )
        )}
      </dl>

      {!owner && isWidth && limit !== undefined && (
        <>
          <div className={styles.track} aria-hidden="true">
            <div
              className={styles.fill}
              style={{ transform: `scaleX(${proposal.current / limit})` }}
            />
            <div
              className={styles.marker}
              style={{ left: `calc(${(proposal.proposed / limit) * 100}% - var(--space-1) / 2)` }}
            />
          </div>
          <div className={ui.legend}>
            <span>
              <span className={`${ui.swatch} ${styles.fillSwatch}`} aria-hidden="true" />
              Current {proposal.current}
            </span>
            <span>
              <span className={`${ui.swatch} ${styles.markSwatch}`} aria-hidden="true" />
              Proposed {proposal.proposed}
            </span>
            <span>Bar end: the {limit}-tick limit</span>
          </div>
        </>
      )}

      <p className={ui.muted}>
        {owner
          ? isWidth && limit !== undefined
            ? `The vault checks the new mandate on chain. The agent can't widen past ${limit} ticks until the transaction lands. To go back, propose ${limit} the same way.`
            : proposal.diff
          : isWidth
            ? `About ${pm(proposal.current)} now, ${pm(proposal.proposed)} after (1 tick ≈ 0.01% of price). ${proposal.clamped ? 'Rounded to the pool’s 20-tick step. ' : ''}Inside the mandate, so the agent applies it at the next block once you confirm.`
            : proposal.diff}
      </p>

      {open && owner && (
        <button
          type="button"
          className={`${ui.primary} ${styles.self}`}
          onClick={sign}
          disabled={busy || noBase}
          aria-busy={busy}
        >
          {busy ? 'Waiting for wallet...' : 'Sign with the owner wallet'}
        </button>
      )}
      {open && !owner && (
        <>
          <div className={styles.actions}>
            <button
              type="button"
              className={ui.primary}
              onClick={() => void act('confirm')}
              disabled={busy || proposal.proposalId === undefined}
              aria-busy={busy}
            >
              {busy ? 'Working...' : `Confirm${isWidth ? ` ${proposal.proposed} ticks` : ''}`}
            </button>
            <button
              type="button"
              className={ui.outline}
              onClick={() => void act('reject')}
              disabled={busy || proposal.proposalId === undefined}
            >
              Reject
            </button>
          </div>
          <p className={`${ui.muted} ${styles.small} ${styles.keys}`}>
            With focus in this card: <kbd>Ctrl</kbd>+<kbd>Enter</kbd> confirm · <kbd>Esc</kbd>{' '}
            reject
          </p>
        </>
      )}
      {noBase && <p role="alert">The vault mandate could not be read.</p>}
      {error && <p role="alert">{error}</p>}

      {result && result !== 'sent' && (
        <div className={styles.actions}>
          <p role="status" className={styles.strong}>
            {result === 'confirmed'
              ? 'Confirmed. The agent picks it up at the next block.'
              : 'Rejected. Nothing changed.'}
          </p>
          {result === 'confirmed' && isWidth && (
            <button
              type="button"
              className={`${ui.outline} ${ui.small}`}
              onClick={() => onAsk(`Set the band width to ${proposal.current} ticks.`)}
            >
              Undo: propose {proposal.current} ticks again
            </button>
          )}
        </div>
      )}
      {result === 'sent' && (
        <div role="status" className={styles.stack}>
          <p className={styles.strong}>Sent. The console updates when the chain event lands.</p>
          <p>
            <a className={ui.mono} href={txUrl(hash)} target="_blank" rel="noreferrer">
              tx {short(hash)} on Blockscout
            </a>{' '}
            <CopyHash value={hash} label="transaction hash" />
          </p>
        </div>
      )}
    </article>
  );
}

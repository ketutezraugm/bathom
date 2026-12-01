'use client';
import type { Mandate } from '@bathom/shared';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { Address } from 'viem';
import Icon from '../../Icon';
import ui from '../../ui.module.css';
import styles from './chat.module.css';
import ProposalCard, { type Proposal } from './ProposalCard';

type Msg = { role: 'user' | 'assistant'; content: string; proposals?: Proposal[] };

const STEP = 20; // pool tick spacing
const EXAMPLES = [
  'Why did you last recentre?',
  'Widen the band to ±1.5%',
  'What does the mandate allow?',
];
const widthAsk = (ticks: number) => `Set the band width to ${ticks} ticks.`;

// The one place that knows the /api/chat wire shape; adapt here if the route streams.
async function askChat(messages: Pick<Msg, 'role' | 'content'>[]) {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ messages }),
  });
  if (!res.ok) {
    // 503 is the CHAT_ENABLED flag and 429 a rate or budget limit: show the server's own words.
    const said = (await res.json().catch(() => null)) as { error?: string } | null;
    const known = (res.status === 503 || res.status === 429) && said?.error;
    throw new Error(known ? said.error : 'Chat is unavailable.');
  }
  return (await res.json()) as { reply: string; proposals?: Proposal[] };
}

type Props = {
  mandate: Mandate | null;
  vault: Address | null;
  /** The band's width in ticks now, null when there is no position. */
  width: number | null;
  readout: ReactNode;
};

export default function Chat({ mandate, vault, width, readout }: Props) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [settled, setSettled] = useState<ReadonlySet<string>>(new Set());
  const [base, setBase] = useState(width);
  const [w, setW] = useState(width ?? 0);
  const [wNote, setWNote] = useState('');
  const field = useRef<HTMLInputElement>(null);

  const limit = mandate?.maxWidthTicks;
  const pending = msgs.some((m, i) =>
    m.proposals?.some((p, j) => p.kind !== 'refused' && !settled.has(`${i}-${j}`)),
  );

  // "/" jumps to the chat box unless the user is already typing somewhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || (e.target as HTMLElement).closest('input, textarea, select')) return;
      e.preventDefault();
      field.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  async function run(next: Msg[]) {
    setMsgs(next);
    setSending(true);
    setError('');
    try {
      const { reply, proposals } = await askChat(
        next.map(({ role, content }) => ({ role, content })),
      );
      setMsgs([...next, { role: 'assistant', content: reply, proposals }]);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  const ask = (content: string) => {
    if (!sending) void run([...msgs, { role: 'user', content }]);
  };

  function send(e: FormEvent) {
    e.preventDefault();
    const content = input.trim();
    if (!content || sending) return;
    setInput('');
    ask(content);
  }

  const settle = (key: string, confirmed?: number) => {
    setSettled((s) => new Set(s).add(key));
    if (confirmed !== undefined) {
      setBase(confirmed);
      setW(confirmed);
    }
  };

  const setWidth = (v: number) => {
    if (limit === undefined) return;
    const snapped = Math.max(STEP, Math.round(v / STEP) * STEP);
    setW(Math.min(snapped, limit));
    setWNote(
      snapped > limit
        ? `Capped at ${limit}, the mandate limit. A wider limit needs the owner: ask in chat.`
        : '',
    );
  };

  const stepper = base !== null && limit !== undefined && (
    <form
      className={styles.stepper}
      onSubmit={(e) => {
        e.preventDefault();
        if (w !== base) ask(widthAsk(w));
      }}
    >
      <div className={styles.stack}>
        <label htmlFor="w" className={styles.label}>
          Band width, ticks
        </label>
        <div className={styles.group}>
          <button
            type="button"
            className={styles.step}
            aria-label={`${STEP} ticks narrower`}
            disabled={w <= STEP || sending}
            onClick={() => setWidth(w - STEP)}
          >
            <Icon name="minus" size="sm" />
          </button>
          <input
            id="w"
            className={styles.num}
            type="number"
            inputMode="numeric"
            min={STEP}
            max={limit}
            step={STEP}
            value={w}
            aria-describedby="w-help"
            onChange={(e) => setW(Number(e.target.value))}
            onBlur={(e) => setWidth(Number(e.target.value) || STEP)}
            onKeyDown={(e) => {
              if (!e.shiftKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
              e.preventDefault();
              setWidth(w + (e.key === 'ArrowUp' ? 100 : -100));
            }}
          />
          <button
            type="button"
            className={styles.step}
            aria-label={`${STEP} ticks wider`}
            disabled={w >= limit || sending}
            onClick={() => setWidth(w + STEP)}
          >
            <Icon name="plus" size="sm" />
          </button>
        </div>
      </div>
      {w !== base && (
        <button className={ui.outline} disabled={sending}>
          Propose {w} ticks
        </button>
      )}
      <p id="w-help" className={`${ui.muted} ${styles.help}`} aria-live="polite">
        {wNote ||
          `About ±${w / 200}% of price · limit ${limit} · ${limit - w} ticks of headroom${w === base ? ' · this is the band now' : ''}`}
      </p>
    </form>
  );

  return (
    <>
      <section aria-label="Band" className={styles.stack}>
        {readout}
        {stepper &&
          (pending ? (
            <p className={`${ui.muted} ${styles.small}`}>
              A proposal is open below. Confirm or reject it before setting another width.
            </p>
          ) : (
            stepper
          ))}
      </section>

      <section aria-label="Operator chat" className={styles.chat}>
        <ol className={styles.list}>
          {msgs.map((m, i) => (
            <li key={i} className={styles.msg}>
              <span className={`${ui.mono} ${ui.muted}`}>
                {m.role === 'user' ? 'You' : 'Agent'}
              </span>
              <p className={m.role === 'user' ? styles.strong : undefined}>{m.content}</p>
              {m.proposals?.map((p, j) => (
                <ProposalCard
                  key={j}
                  proposal={p}
                  mandate={mandate}
                  vault={vault}
                  onSettled={(confirmed) => settle(`${i}-${j}`, confirmed)}
                  onAsk={ask}
                />
              ))}
            </li>
          ))}
          {sending && (
            <li className={styles.msg} aria-label="Waiting for a reply">
              <span className={`${ui.mono} ${ui.muted}`}>Agent</span>
              <div className={styles.bar} />
              <div className={`${styles.bar} ${styles.short}`} />
            </li>
          )}
        </ol>

        {error && (
          <p role="alert" className={styles.strong}>
            {error} The width control above and the vault still work.{' '}
            <Link href="/console/vault" className={styles.plain}>
              Open the vault
            </Link>{' '}
            <button
              type="button"
              className={`${ui.outline} ${ui.small} ${styles.retry}`}
              disabled={sending}
              onClick={() => void run(msgs)}
            >
              Retry
            </button>
          </p>
        )}

        <div className={styles.stack}>
          <div className={styles.chips}>
            <span className={`${ui.muted} ${styles.small}`}>Try</span>
            {EXAMPLES.map((t) => (
              <button
                key={t}
                type="button"
                className={styles.chip}
                onClick={() => {
                  setInput(t);
                  field.current?.focus();
                }}
              >
                {t}
              </button>
            ))}
          </div>
          <form className={styles.compose} onSubmit={send}>
            <input
              ref={field}
              className={styles.input}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Escape' && setInput('')}
              placeholder="Ask about the position or propose a change"
              aria-label="Message to the agent"
              aria-describedby="keys"
              disabled={sending}
            />
            <button className={`${ui.primary} ${ui.large}`} disabled={sending} aria-busy={sending}>
              {sending ? 'Sending...' : 'Send'}
            </button>
          </form>
          <p id="keys" className={`${ui.muted} ${styles.small} ${styles.keys}`}>
            <kbd>/</kbd> jump to chat · <kbd>Enter</kbd> send · <kbd>Esc</kbd> clear ·{' '}
            <kbd>Shift</kbd>+<kbd>Up</kbd>/<kbd>Down</kbd> in the width box steps 100 ticks (the
            buttons step {STEP})
          </p>
          <p className={`${ui.muted} ${styles.small}`}>
            The agent reads state and proposes. Nothing moves funds without your confirm or the
            owner&rsquo;s signature.
          </p>
        </div>
      </section>
    </>
  );
}

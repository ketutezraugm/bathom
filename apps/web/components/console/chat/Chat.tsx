'use client';
import type { Mandate } from '@bathom/shared';
import { useState, type FormEvent } from 'react';
import type { Address } from 'viem';
import styles from './chat.module.css';
import ProposalCard, { type Proposal } from './ProposalCard';

type Msg = { role: 'user' | 'assistant'; content: string; proposals?: Proposal[] };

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
    throw new Error(known ? said.error : 'Chat is unavailable. Controls still work.');
  }
  return (await res.json()) as { reply: string; proposals?: Proposal[] };
}

export default function Chat({
  mandate,
  vault,
}: {
  mandate: Mandate | null;
  vault: Address | null;
}) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function send(e: FormEvent) {
    e.preventDefault();
    const content = input.trim();
    if (!content || sending) return;
    const next: Msg[] = [...msgs, { role: 'user', content }];
    setMsgs(next);
    setInput('');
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

  return (
    <section className={styles.panel} aria-label="Operator chat">
      <ol className={styles.list}>
        {msgs.map((m, i) => (
          <li key={i} className={styles[m.role]}>
            <p>{m.content}</p>
            {m.proposals?.map((p, j) => (
              <ProposalCard key={j} proposal={p} mandate={mandate} vault={vault} />
            ))}
          </li>
        ))}
        {sending && <li className={styles.skeleton} aria-label="Waiting for a reply" />}
      </ol>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <form className={styles.row} onSubmit={send}>
        <input
          className={styles.input}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about the position or propose a change"
          aria-label="Message"
          disabled={sending}
        />
        <button className={styles.button} disabled={sending || !input.trim()}>
          {sending ? 'Sending...' : 'Send'}
        </button>
      </form>
    </section>
  );
}

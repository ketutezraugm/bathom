'use client';
import { hashkey } from '@bathom/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import ui from '../../ui.module.css';
import styles from './chat.module.css';
import { connect, short } from './wallet';

type Problem = { kind: 'wallet'; account: string } | { kind: 'network'; chainId: number } | null;

const netName = (id: number) => (id === 1 ? 'Ethereum (1)' : `chain ${id}`);

export default function SignIn({ expected }: { expected: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem>(null);
  const [error, setError] = useState('');
  const want = expected ? short(expected) : 'the operator wallet';

  async function signIn() {
    setBusy(true);
    setProblem(null);
    setError('');
    try {
      const { nonce, message } = (await (await fetch('/api/auth/nonce')).json()) as {
        nonce: string;
        message: string;
      };
      const { client, account } = await connect();
      const chainId = await client.getChainId();
      if (chainId !== hashkey.id) return setProblem({ kind: 'network', chainId });
      // The server still decides; this only spares a wrong wallet a pointless signature.
      if (expected && account.toLowerCase() !== expected.toLowerCase())
        return setProblem({ kind: 'wallet', account });
      const signature = await client.signMessage({ account, message });
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ nonce, signature }),
      });
      if (!res.ok) return setProblem({ kind: 'wallet', account });
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function switchNetwork() {
    try {
      const { client } = await connect();
      await client.switchChain({ id: hashkey.id });
      await signIn();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <main id="main" className={styles.signMain}>
      <section aria-labelledby="si-h" className={`${ui.panel} ${styles.signPanel}`}>
        <h1 id="si-h" className={ui.figure}>
          Operator console
        </h1>
        <p className={ui.muted}>
          Chat with the market-making agent and propose mandate changes. The wallet signs a message
          to sign in. Nothing is sent on chain.
        </p>
        <p className={styles.small}>
          Expects the operator wallet {expected && <span className={ui.mono}>{want}</span>} on
          HashKey Chain ({hashkey.id}).
        </p>
        <button
          type="button"
          className={`${ui.primary} ${ui.large} ${styles.start}`}
          onClick={signIn}
          disabled={busy}
          aria-busy={busy}
        >
          {busy ? 'Waiting for wallet...' : 'Sign in with the operator wallet'}
        </button>
        {problem?.kind === 'wallet' && (
          <p role="alert" className={styles.strong}>
            That wallet ({short(problem.account)}) is not the operator. Switch to {want} in your
            wallet and sign in again.
          </p>
        )}
        {problem?.kind === 'network' && (
          <div role="alert" className={styles.stack}>
            <p className={styles.strong}>
              Your wallet is on {netName(problem.chainId)}. Sign in on HashKey Chain ({hashkey.id}).
            </p>
            <button type="button" className={ui.outline} onClick={switchNetwork}>
              Switch to HashKey Chain ({hashkey.id})
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className={styles.strong}>
            {error}
          </p>
        )}
        <p className={`${ui.muted} ${styles.small}`}>
          Everything the console reads is public on the <Link href="/">live pool</Link>.
        </p>
      </section>
    </main>
  );
}

'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import styles from './chat.module.css';
import { connect } from './wallet';

export default function SignIn() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function signIn() {
    setBusy(true);
    setError('');
    try {
      const { nonce, message } = (await (await fetch('/api/auth/nonce')).json()) as {
        nonce: string;
        message: string;
      };
      const { client, account } = await connect();
      const signature = await client.signMessage({ account, message });
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ nonce, signature }),
      });
      if (!res.ok) throw new Error('That wallet is not the operator.');
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.panel}>
      <button className={styles.button} onClick={signIn} disabled={busy}>
        {busy ? 'Waiting for wallet...' : 'Sign in with the operator wallet'}
      </button>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </section>
  );
}

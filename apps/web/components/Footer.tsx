'use client';
import { useEffect, useState } from 'react';
import styles from './Footer.module.css';

type Health = { commit: string; heartbeats: Record<string, number | null> };

const ago = (s: number | null) =>
  s === null ? 'not seen yet' : s < 120 ? `seen ${s} s ago` : `seen ${Math.round(s / 60)} min ago`;

export default function Footer() {
  const [h, setH] = useState<Health | null>(null);
  useEffect(() => {
    const load = () =>
      fetch('/health')
        .then((r) => r.json() as Promise<Health>)
        .then(setH)
        .catch(() => setH(null));
    load();
    const id = setInterval(load, 10_000);
    return () => clearInterval(id);
  }, []);
  return (
    <footer className={styles.footer}>
      <span>
        mm-agent {h ? ago(h.heartbeats['mm-agent'] ?? null) : '...'} · pay-agent{' '}
        {h ? ago(h.heartbeats['pay-agent'] ?? null) : '...'}
      </span>
      <span>Vault and pool on HashKey Chain mainnet (177). HSP payments on QA testnet.</span>
      <span className={styles.mono}>build {h ? h.commit.slice(0, 7) : '...'}</span>
    </footer>
  );
}

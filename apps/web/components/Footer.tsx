'use client';
import { useEffect, useState } from 'react';
import styles from './Footer.module.css';

// Agent heartbeats live in the Home status line (IDENTITY rules); the footer only names the build.
export default function Footer() {
  const [commit, setCommit] = useState<string | null>(null);
  useEffect(() => {
    fetch('/health')
      .then((r) => r.json() as Promise<{ commit: string }>)
      .then((h) => setCommit(h.commit.slice(0, 7)))
      .catch(() => setCommit(null));
  }, []);
  return (
    <footer className={styles.footer}>
      <span>
        Vault and pool on HashKey Chain mainnet (177). HSP payments on QA testnet.{' '}
        <a href="/#how">How Bathom works</a>
      </span>
      <span className={styles.mono}>build {commit ?? '...'}</span>
    </footer>
  );
}

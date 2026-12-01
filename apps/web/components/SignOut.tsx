'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import ui from './ui.module.css';

export default function SignOut() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const out = async () => {
    setBusy(true);
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    router.refresh();
  };
  return (
    <button type="button" className={`${ui.outline} ${ui.small}`} onClick={out} disabled={busy}>
      {busy ? 'Signing out...' : 'Sign out'}
    </button>
  );
}

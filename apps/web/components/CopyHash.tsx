'use client';
import { useState } from 'react';
import Icon from './Icon';
import ui from './ui.module.css';

const short = (v: string) => (v.length > 14 ? `${v.slice(0, 6)}…${v.slice(-4)}` : v);

/** A hash that copies its full value; the label says what it is ("HSP payment", "EAS record"). */
export default function CopyHash({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked (insecure origin or denied): the full value stays in the accessible name
    }
  };
  return (
    <button type="button" className={ui.hash} onClick={copy} aria-label={`Copy ${label} ${value}`}>
      <span aria-live="polite">{copied ? 'Copied' : short(value)}</span>
      <Icon name="copy" size="sm" />
    </button>
  );
}

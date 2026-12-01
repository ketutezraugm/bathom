'use client';
import type { ReactNode } from 'react';
import Icon from './Icon';
import ui from './ui.module.css';

/** The page's "What the terms mean" disclosure; <Term> links open it. */
export function Glossary({ items }: { items: [term: string, meaning: ReactNode][] }) {
  return (
    <details id="terms" className={ui.details}>
      <summary>
        <Icon name="chevron" size="sm" />
        What the terms on this page mean
      </summary>
      <dl className={ui.gloss}>
        {items.map(([t, d]) => (
          <div key={t} style={{ display: 'contents' }}>
            <dt>{t}</dt>
            <dd>{d}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

export function Term({ children }: { children: ReactNode }) {
  const open = () => {
    const el = document.getElementById('terms');
    if (el instanceof HTMLDetailsElement) el.open = true;
  };
  return (
    <a className={ui.term} href="#terms" onClick={open}>
      {children}
    </a>
  );
}

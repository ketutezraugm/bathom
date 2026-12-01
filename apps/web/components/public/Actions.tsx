import Link from 'next/link';
import type { FeedItem } from '../../lib/data';
import CopyHash from '../CopyHash';
import Icon from '../Icon';
import ui from '../ui.module.css';
import { shortHash } from './format';
import s from './public.module.css';

const tx = (h: string) => `https://hsk.blockscout.com/tx/${h}`;
const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-GB');

type Props = { items: FeedItem[] | null; failed: boolean; sample?: boolean };

export default function Actions({ items, failed, sample }: Props) {
  if (!items)
    return failed ? (
      <p>Actions are unavailable right now.</p>
    ) : (
      <div className={s.skeleton} aria-busy="true" />
    );
  if (!items.length) return <p>No actions yet.</p>;
  return (
    <>
      <ul className={s.feed}>
        {items.map((a) => (
          <li key={a.id}>
            <span className={`${ui.mono} ${ui.muted}`}>{clock(a.ts)}</span>
            <span>
              <strong>{a.kind}</strong> {a.reason}{' '}
              {a.tx_hash && sample && (
                <span className={`${ui.mono} ${ui.muted}`}>tx {shortHash(a.tx_hash)}</span>
              )}
              {a.tx_hash && !sample && (
                <span className={s.nowrap}>
                  <a href={tx(a.tx_hash)} className={ui.mono} aria-label="View transaction">
                    tx <Icon name="link-out" size="sm" />
                  </a>{' '}
                  <CopyHash value={a.tx_hash} label="transaction hash" />
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
      <Link href="/history" className={s.self}>
        All agent actions in Run history
      </Link>
    </>
  );
}

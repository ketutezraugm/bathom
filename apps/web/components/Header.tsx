import Image from 'next/image';
import Link from 'next/link';
import logo from '../assets/lockup-on-ground.svg';
import s from './Header.module.css';
import SignOut from './SignOut';

type Current = 'pool' | 'history' | 'client' | 'signin' | 'chat' | 'vault' | null;

/** One top bar for every page; signed-in operators get Chat and Vault after the public links. */
export default function Header({ current, operator }: { current: Current; operator?: string }) {
  const tab = (href: string, label: string, key: Current) => (
    <Link className={s.tab} href={href} aria-current={current === key ? 'page' : undefined}>
      {label}
    </Link>
  );
  return (
    <header className={s.header}>
      <Link href="/" className={s.logo}>
        <Image src={logo} alt="bathom" className={s.logoImg} priority />
      </Link>
      <nav aria-label="Main" className={s.nav}>
        {tab('/', 'Live pool', 'pool')}
        {tab('/history', 'Run history', 'history')}
        {tab('/client', 'Client', 'client')}
        {operator && (
          <>
            <span className={s.sep} aria-hidden="true" />
            {tab('/console', 'Chat', 'chat')}
            {tab('/console/vault', 'Vault', 'vault')}
          </>
        )}
      </nav>
      <div className={s.end}>
        {operator ? (
          <>
            <span className={s.who}>Operator {operator}</span>
            <SignOut />
          </>
        ) : (
          <Link
            className={s.cta}
            href="/console"
            aria-current={current === 'signin' ? 'page' : undefined}
          >
            Operator console
          </Link>
        )}
      </div>
    </header>
  );
}

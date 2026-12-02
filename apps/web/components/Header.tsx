'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import logo from '../assets/lockup-on-ground.svg';
import s from './Header.module.css';
import SignOut from './SignOut';

/**
 * One top bar for every page. Signed-in operators get Chat and Vault after the public links;
 * `operator` is their short address, or true when it isn't known.
 */
export default function Header({ operator }: { operator?: string | true }) {
  const path = usePathname();
  const tab = (href: string, label: string) => (
    <Link className={s.tab} href={href} aria-current={path === href ? 'page' : undefined}>
      {label}
    </Link>
  );
  return (
    <header className={s.header}>
      <Link href="/" className={s.logo}>
        <Image src={logo} alt="bathom" className={s.logoImg} priority />
      </Link>
      <nav aria-label="Main" className={s.nav}>
        {tab('/', 'Live pool')}
        {tab('/history', 'Run history')}
        {tab('/client', 'Client')}
        {tab('/market', 'Market')}
        {operator && (
          <>
            <span className={s.sep} aria-hidden="true" />
            {tab('/console', 'Chat')}
            {tab('/console/vault', 'Vault')}
          </>
        )}
      </nav>
      <div className={s.end}>
        {operator ? (
          <>
            <span className={s.who}>Operator{operator === true ? '' : ` ${operator}`}</span>
            <SignOut />
          </>
        ) : (
          <Link
            className={s.cta}
            href="/console"
            aria-current={path.startsWith('/console') ? 'page' : undefined}
          >
            Operator console
          </Link>
        )}
      </div>
    </header>
  );
}

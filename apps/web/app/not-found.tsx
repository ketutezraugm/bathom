import Link from 'next/link';
import Echogram, { type Level } from '../components/Echogram';
import Header from '../components/Header';
import ui from '../components/ui.module.css';
import s from './not-found.module.css';

const empty: Level[][] = Array.from({ length: 36 }, () => Array<Level>(6).fill(0));

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main" className={s.main}>
        <div className={s.box}>
          <div className={s.art}>
            <svg
              viewBox="0 0 240 64"
              className={s.ping}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M60 60a60 60 0 0 1 120 0" />
              <path d="M96 60a24 24 0 0 1 48 0" />
              <path d="M120 56v4" />
            </svg>
            <Echogram
              columns={empty}
              label="An empty trace: nothing recorded here."
              phoneColumns={36}
            />
          </div>
          <div className={s.copy}>
            <h1 className={s.title}>Nothing at this depth.</h1>
            <p className={ui.muted}>This page doesn&apos;t exist. The live pool does.</p>
          </div>
          <Link href="/" className={`${ui.primary} ${ui.large}`}>
            Back to the live pool
          </Link>
        </div>
      </main>
    </>
  );
}

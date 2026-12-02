import Header from '../../components/Header';
import s from '../history/history.module.css';

export default function Loading() {
  return (
    <>
      <Header />
      <main id="main" className={s.main}>
        <div className={s.title}>
          <h1>Market makers</h1>
        </div>
        <div className={s.skeleton} aria-busy="true" aria-label="Loading market makers">
          <div />
          <div />
          <div />
        </div>
      </main>
    </>
  );
}

import CopyHash from '../../components/CopyHash';
import { Glossary, Term } from '../../components/Glossary';
import Header from '../../components/Header';
import { num, pct, shortHash, usdc } from '../../components/public/format';
import ui from '../../components/ui.module.css';
import { loadMarket, type Maker } from '../../lib/market';
import s from '../history/history.module.css';

export const dynamic = 'force-dynamic';

const QUICKSTART = 'https://github.com/ketutezraugm/bathom/blob/main/docs/CLIENT-QUICKSTART.md';
const day = (iso: string) => iso.slice(0, 10);

async function read(): Promise<Maker[] | null> {
  try {
    return (await loadMarket()).value;
  } catch {
    return null;
  }
}

export default async function Market() {
  const makers = await read();
  return (
    <>
      <Header />
      <main id="main" className={s.main}>
        <div className={s.title}>
          <h1>Market makers</h1>
          <p className={ui.muted}>
            Every signed terms document, with the record each one has earned on EAS over the last 48
            hours. Reputation is read from the chain, not from our database. To choose a maker, pin
            its terms hash in your client.
          </p>
        </div>

        {makers === null ? (
          <p role="alert" className={s.alert}>
            The market is unavailable right now. Reload the page to try again.
          </p>
        ) : makers.length === 0 ? (
          <p className={s.lead}>No market maker has published signed terms yet.</p>
        ) : (
          <div className={s.block}>
            <p role="status" className={s.lead}>
              {makers.length} market maker{makers.length === 1 ? '' : 's'} so far.
            </p>
            <div className={s.wrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th scope="col">Maker</th>
                    <th scope="col" className={s.num}>
                      Band
                    </th>
                    <th scope="col" className={s.num}>
                      Price per hour
                    </th>
                    <th scope="col">Valid until</th>
                    <th scope="col" className={s.num}>
                      Hours metered
                    </th>
                    <th scope="col" className={s.num}>
                      <Term>Blocks counted</Term>
                    </th>
                    <th scope="col" className={s.num}>
                      Owed in total
                    </th>
                    <th scope="col" className={s.num}>
                      Clients
                    </th>
                    <th scope="col">Terms hash</th>
                  </tr>
                </thead>
                <tbody className={ui.mono}>
                  {makers.map((m) => {
                    const r = m.reputation;
                    return (
                      <tr key={m.termsHash}>
                        <td data-label="Maker">{shortHash(m.terms.signer)}</td>
                        <td className={s.num} data-label="Band">
                          ±{pct(m.terms.band_bps)}
                        </td>
                        <td className={s.num} data-label="Price per hour">
                          {usdc(m.terms.price_usd_micros_per_hour)} USDC
                        </td>
                        <td data-label="Valid until">{day(m.terms.valid_until)}</td>
                        <td className={s.num} data-label="Hours metered">
                          {r ? num(r.hours) : '0'}
                        </td>
                        <td className={s.num} data-label="Blocks counted">
                          {r && r.total > 0 ? `${((100 * r.inBand) / r.total).toFixed(1)}%` : '—'}
                        </td>
                        <td className={s.num} data-label="Owed in total">
                          {r ? `${usdc(Number(r.owedMicros))} USDC` : '—'}
                        </td>
                        <td className={s.num} data-label="Clients">
                          {r ? num(r.clients) : '0'}
                        </td>
                        <td data-label="Terms hash">
                          <CopyHash value={m.termsHash} label="terms hash" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className={`${ui.muted} ${s.note}`}>
              To pick a maker, copy its terms hash and pin it in your payment agent as the
              quickstart shows. <a href={QUICKSTART}>Client quickstart</a>
            </p>
          </div>
        )}
        <Glossary
          items={[
            [
              'Blocks counted',
              'Share of blocks, across all metered hours, where the maker’s liquidity sat within its band of the price.',
            ],
            [
              'Clients',
              'Distinct payment agents that attested at least one hour under these terms.',
            ],
            [
              'Terms hash',
              'The fingerprint of the signed terms. A client pins it so only these terms are paid.',
            ],
          ]}
        />
      </main>
    </>
  );
}

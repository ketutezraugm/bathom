import { z } from 'zod';
import CopyHash from '../CopyHash';
import Icon from '../Icon';
import ui from '../ui.module.css';
import { num, usdc } from './format';
import s from './public.module.css';

const ListSchema = z.array(
  z.object({
    uid: z.string(),
    attester: z.string(),
    time: z.number(),
    blocks_in_band: z.number(),
    blocks_total: z.number(),
    owed_usd_micros: z.string().transform(Number),
  }),
);
export type OutsideClient = z.output<typeof ListSchema>[number];

export async function fetchOutsideClients() {
  const res = await fetch('/api/outside-clients');
  if (!res.ok) throw new Error(`/api/outside-clients: ${res.status}`);
  return ListSchema.parse(await res.json());
}

export default function OutsideClients({
  items,
  failed,
}: {
  items: OutsideClient[] | null;
  failed: boolean;
}) {
  if (!items)
    return failed ? (
      <p>Outside clients are unavailable right now.</p>
    ) : (
      <div className={s.skeleton} aria-busy="true" />
    );
  if (!items.length) return <p>No outside client has metered our terms in the last 48 hours.</p>;
  return (
    <div className={s.stack}>
      {items.map((c) => (
        <div key={c.uid} className={s.stackTight}>
          <p>
            <span className={ui.mono}>
              {new Date(c.time * 1000).toISOString().slice(0, 16).replace('T', ' ')} UTC
            </span>{' '}
            An outside client’s agent counted {num(c.blocks_in_band)} of {num(c.blocks_total)}{' '}
            blocks and owed {usdc(c.owed_usd_micros)} USDC.
          </p>
          <details className={ui.details}>
            <summary>
              <Icon name="chevron" size="sm" />
              Proof
            </summary>
            <dl className={ui.gloss}>
              <dt>Their attester</dt>
              <dd>
                <CopyHash value={c.attester} label="attester address" />
              </dd>
              <dt>EAS record</dt>
              <dd>
                <CopyHash value={c.uid} label="EAS record" />
              </dd>
            </dl>
          </details>
        </div>
      ))}
    </div>
  );
}

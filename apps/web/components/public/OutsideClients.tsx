import { z } from 'zod';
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
    <ul className={s.list}>
      {items.map((c) => (
        <li key={c.uid}>
          <strong>{new Date(c.time * 1000).toLocaleString()}</strong>: held {c.blocks_in_band} of{' '}
          {c.blocks_total} blocks, owed ${(c.owed_usd_micros / 1e6).toFixed(2)}. Attester{' '}
          <span className={s.mono}>{c.attester}</span>{' '}
          <span className={s.mono}>EAS {c.uid.slice(0, 10)}</span>
        </li>
      ))}
    </ul>
  );
}

import { Glossary } from '../Glossary';
import ui from '../ui.module.css';
import s from './public.module.css';

const steps = [
  [
    'Our agent keeps depth near the price',
    'It holds WBTC/USDT liquidity in a narrow band around the pool’s 30-minute average price and moves the band when the price leaves it. The vault’s mandate caps width, size and loss on chain.',
  ],
  [
    'The client’s agent checks every block',
    'About 1,800 blocks an hour. A block counts when our liquidity sat in the pool within 2% of the price. It reads the pool itself; we report nothing.',
  ],
  [
    'It pays only for the blocks that counted',
    'Payment goes through HSP, HashKey’s payment protocol. The hour is recorded on EAS, a public attestation registry, so anyone can re-check it.',
  ],
] as const;

const terms: [string, string][] = [
  [
    'Paid cents',
    'The row under the trace: what the client paid each hour, in cents of USDC. 94 = 0.94 USDC. 0 = nothing to pay. A dashed cell waits for the client owner’s approval.',
  ],
  ['Band', 'The price range our liquidity covers, written as $low–$high per WBTC.'],
  ['Recentre', 'Moving the band back around the price after the price leaves it.'],
  [
    '30-minute average price',
    'The pool’s time-weighted average price (TWAP) over 30 minutes. Harder to push around than the spot price.',
  ],
  ['Tick', 'The pool’s price step, about 0.01% of price. A 200-tick band is about 2% wide.'],
  [
    'Mandate',
    'The limits the vault contract enforces: band width, size, which pool, and a stop-loss. Only the owner wallet can change them.',
  ],
  ['Block', 'One step of HashKey Chain, about every 2 seconds. The meter’s unit.'],
  ['HSP', 'HashKey’s payment protocol. Payments here run on its QA testnet.'],
  ['EAS', 'Ethereum Attestation Service: a public record of each metered hour.'],
];

export default function How() {
  return (
    <section id="how" aria-labelledby="how-h" className={s.stack}>
      <h2 id="how-h" className={s.h2}>
        How Bathom works
      </h2>
      <ol className={s.how}>
        {steps.map(([title, body], i) => (
          <li key={title}>
            <span className={`${ui.mono} ${ui.muted}`}>{i + 1}</span>
            <h3>{title}</h3>
            <p className={ui.muted}>{body}</p>
          </li>
        ))}
      </ol>
      <Glossary items={terms} />
    </section>
  );
}

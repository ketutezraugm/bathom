import s from './Echogram.module.css';

export type Level = 0 | 1 | 2 | 3 | 4;

const fill = ['var(--echo-0)', 'var(--echo-1)', 'var(--echo-2)', 'var(--echo-3)', 'var(--echo-4)'];

type Props = {
  /** One array per column (oldest first), one level per row (top row = highest price). */
  columns: Level[][];
  /** Plain-language summary for screen readers. */
  label: string;
  /** Price labels: top, middle, bottom. */
  y?: [string, string, string];
  /** Time labels: start (wide), start (phone), end. */
  x?: [string, string, string];
  /** Columns kept on phones (the newest ones). */
  phoneColumns?: number;
  /** Cell width:height; 2 gives a short strip. */
  aspect?: 1 | 2;
};

/** The echogram: time across, price up, liquidity as one ramp (IDENTITY "Art medium"). */
export default function Echogram({ columns, label, y, x, phoneColumns = 24, aspect = 1 }: Props) {
  const rows = columns[0]?.length ?? 0;
  const old = columns.length - phoneColumns;
  return (
    <div className={s.wrap}>
      <div className={s.plot}>
        {y && (
          <div className={s.y} aria-hidden="true">
            <span>{y[0]}</span>
            <span>{y[1]}</span>
            <span>{y[2]}</span>
          </div>
        )}
        <div
          className={s.grid}
          role="img"
          aria-label={label}
          style={{ gridTemplateRows: `repeat(${rows}, auto)` }}
        >
          {columns.flatMap((col, c) =>
            col.map((lvl, r) => (
              <div
                key={`${c}-${r}`}
                className={`${s.cell} ${c < old ? s.old : ''} ${c === columns.length - 1 ? s.now : ''}`}
                style={{ background: fill[lvl], aspectRatio: aspect }}
              />
            )),
          )}
        </div>
      </div>
      {x && (
        <div className={`${s.x} ${y ? s.pad : ''}`} aria-hidden="true">
          <span className={s.wide}>{x[0]}</span>
          <span className={s.phone}>{x[1]}</span>
          <span>{x[2]}</span>
        </div>
      )}
    </div>
  );
}

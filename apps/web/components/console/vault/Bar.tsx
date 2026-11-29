import s from './vault.module.css';

export default function Bar({ label, pct, note }: { label: string; pct: number; note: string }) {
  return (
    <div>
      <div className={s.row}>
        <strong>{label}</strong>
        <span className={s.muted}>{note}</span>
      </div>
      <div
        className={s.track}
        role="meter"
        aria-label={label}
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={s.fill} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

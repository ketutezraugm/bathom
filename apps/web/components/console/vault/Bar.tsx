import ui from '../../ui.module.css';
import s from './vault.module.css';

type Props = { label: string; note: string; pct: number; aria: string };

export default function Bar({ label, note, pct, aria }: Props) {
  return (
    <div className={s.bar}>
      <div className={s.barHead}>
        <span>{label}</span>
        <span className={`${ui.mono} ${ui.muted}`}>{note}</span>
      </div>
      <div
        className={s.track}
        role="meter"
        aria-label={aria}
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className={s.fill} style={{ transform: `scaleX(${pct / 100})` }} />
      </div>
    </div>
  );
}

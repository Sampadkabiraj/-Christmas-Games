import { teamInfo } from '../selectors.js';
import { useStore } from '../store.jsx';

/** Row of team chips (one per team). `counts` = rounds played per team. */
export default function TeamPicker({ current, onPick, disabled, counts, target, scores }) {
  const { state } = useStore();
  const info = teamInfo(state);
  return (
    <div className="team-picker">
      {info.map((t) => (
        <button
          key={t.idx}
          className={`team-chip ${current === t.idx ? 'active' : ''}`}
          disabled={disabled && current !== t.idx}
          onClick={() => onPick(t.idx)}
          title={t.leader ? `Leader: ${t.leader}` : ''}
        >
          <span className="chip-name">{t.name}</span>
          {t.leader && <span className="chip-leader">{t.leader}</span>}
          <span className="chip-meta">
            {scores && <b>{scores[t.idx]} pts</b>}
            {counts && <span>{counts[t.idx]}/{target} rounds</span>}
          </span>
        </button>
      ))}
    </div>
  );
}

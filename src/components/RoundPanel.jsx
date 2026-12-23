import { Check } from 'lucide-react';
import { teamInfo } from '../selectors.js';
import { useStore, teamCountOf } from '../store.jsx';

/**
 * Side panel for a game: the round on top, the team that is playing now with its
 * points, then every team with a tick once it has played in this round.
 */
export default function RoundPanel({ rounds, totalRounds, currentTeam, scores, label = 'points', onPick }) {
  const { state } = useStore();
  const tc = teamCountOf(state);
  const info = teamInfo(state);
  const counts = Array(tc).fill(0);
  rounds.forEach((r) => { counts[r.team] += 1; });
  const minPlayed = Math.min(...counts);
  const round = Math.min(totalRounds, minPlayed + 1);
  const allDone = minPlayed >= totalRounds;
  const playedThisRound = (i) => allDone || counts[i] >= round;
  const doneInRound = info.filter((t) => playedThisRound(t.idx)).length;

  return (
    <aside className="card side round-panel">
      <div className="rp-round">
        <span className="rp-label">ROUND</span>
        <span className="rp-num">{allDone ? totalRounds : round}<small> / {totalRounds}</small></span>
        <div className="rp-dots">
          {Array.from({ length: totalRounds }, (_, i) => (
            <i key={i} className={i + 1 < round || allDone ? 'done' : i + 1 === round ? 'now' : ''} />
          ))}
        </div>
        <span className="muted small">{allDone ? 'All rounds complete' : `${doneInRound} of ${tc} teams played this round`}</span>
      </div>

      <div className="rp-now">
        <span className="rp-label">NOW PLAYING</span>
        <div className="rp-now-row">
          <span className="rp-team">{info[currentTeam].name}</span>
          <span className="rp-pts">{scores[currentTeam]}<small> {label}</small></span>
        </div>
        {info[currentTeam].leader && (
          <div className="muted small">{[info[currentTeam].leader, ...info[currentTeam].members].join(' · ')}</div>
        )}
      </div>

      <ul className="rp-list">
        {info.map((t) => (
          <li
            key={t.idx}
            className={`${t.idx === currentTeam ? 'now' : ''} ${playedThisRound(t.idx) ? 'played' : ''} ${onPick ? 'pickable' : ''}`}
            onClick={onPick ? () => onPick(t.idx) : undefined}
            title={onPick && t.idx !== currentTeam ? `Switch to ${t.name}` : undefined}
          >
            <span className="rp-tick">{playedThisRound(t.idx) ? <Check size={14} /> : null}</span>
            <span className="grow">{t.name}</span>
            <b>{scores[t.idx]}</b>
          </li>
        ))}
      </ul>
    </aside>
  );
}

import { Crown, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { useStore } from '../store.jsx';
import { useDialogs } from '../components/Dialogs.jsx';
import LeaderboardTable from '../components/LeaderboardTable.jsx';
import { leaderboard } from '../selectors.js';
import { celebrate } from '../lib/confetti.js';
import { sfx } from '../lib/sfx.js';

export default function Leaderboard() {
  const { state, dispatch } = useStore();
  const { confirm } = useDialogs();
  const rows = leaderboard(state);
  const anyScore = rows.some((r) => r.total > 0);
  const podium = [rows[1], rows[0], rows[2]];

  const reset = async () => {
    if (await confirm({ title: 'Reset ALL scores?', message: 'Song Guess and Dumb Charades scores for every team go back to 0. Round history and used songs/movies are kept.', confirmText: 'Reset scores', requireText: 'RESET' })) {
      dispatch({ type: 'RESET_SCORES' });
    }
  };

  return (
    <div className="page">
      <div className="page-head">
        <h2><Trophy /> Live Leaderboard</h2>
        <div className="row gap">
          <button className="btn gold" onClick={() => { celebrate(); sfx.correct(); }} disabled={!anyScore}><Sparkles size={18} /> Celebrate the Leader</button>
          <button className="btn red" onClick={reset}><RotateCcw size={18} /> Reset Scores</button>
        </div>
      </div>

      {anyScore && (
        <div className="podium">
          {podium.map((r, i) => r && (
            <div key={r.idx} className={`podium-step p${[2, 1, 3][i]}`}>
              {i === 1 && <Crown className="podium-crown" size={44} />}
              <div className="podium-name">{r.name}</div>
              <div className="podium-score">{r.total}</div>
              <div className="podium-block">{[2, 1, 3][i]}</div>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <LeaderboardTable showMembers />
      </div>
    </div>
  );
}

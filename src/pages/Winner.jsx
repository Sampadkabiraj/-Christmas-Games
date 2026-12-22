import { useEffect, useState } from 'react';
import { Crown, Medal, Sparkles, AlertTriangle, RotateCcw, Gift } from 'lucide-react';
import { useStore } from '../store.jsx';
import LeaderboardTable from '../components/LeaderboardTable.jsx';
import { charadesDone, leaderboard, songDone } from '../selectors.js';
import { celebrate } from '../lib/confetti.js';
import { sfx } from '../lib/sfx.js';

export default function Winner() {
  const { state } = useStore();
  const rows = leaderboard(state);
  const finished = songDone(state) && charadesDone(state);
  const [override, setOverride] = useState(false);
  const [stage, setStage] = useState(0); // 0 = drumroll, 1 = champions, 2 = full results

  // Group teams by distinct score tier so ties are handled fairly.
  const tiers = [...new Set(rows.map((r) => r.rank))];
  const winners = rows.filter((r) => r.rank === tiers[0]);
  const second = tiers[1] ? rows.filter((r) => r.rank === tiers[1]) : [];
  const third = tiers[2] ? rows.filter((r) => r.rank === tiers[2]) : [];

  useEffect(() => {
    if (stage !== 1) return undefined;
    celebrate(6000);
    sfx.correct();
    const id = setTimeout(() => celebrate(4000), 6500);
    return () => clearTimeout(id);
  }, [stage]);

  if (!finished && !override) {
    return (
      <div className="page">
        <div className="card center">
          <AlertTriangle size={48} className="gold-text" />
          <h2>The games are not finished yet</h2>
          <p className="muted">
            Song Guess: {songDone(state) ? '✔ complete' : 'in progress'} · Dumb Charades: {charadesDone(state) ? '✔ complete' : 'in progress'}
          </p>
          <div className="row gap center-row">
            <a className="btn ghost" href="#/leaderboard">View Leaderboard</a>
            <button className="btn gold" onClick={() => setOverride(true)}>Show Final Results Anyway</button>
          </div>
        </div>
      </div>
    );
  }

  const reveal = () => {
    sfx.drumroll();
    setTimeout(() => setStage(1), 1900);
  };

  return (
    <div className="page winner-page">
      <h2 className="announce">AND THE CHRISTMAS GAME CHAMPIONS ARE...</h2>

      {stage === 0 && (
        <div className="center">
          <div className="gift-big" onClick={reveal} role="button" tabIndex={0}><Gift size={72} strokeWidth={1.2} /></div>
          <button className="btn gold big" onClick={reveal}><Sparkles size={22} /> Reveal the Champions</button>
        </div>
      )}

      {stage >= 1 && (
        <>
          <div className="champions">
            {winners.map((w) => (
              <div key={w.idx} className="champion-card">
                <Crown size={64} className="champion-crown" />
                <div className="champion-name">{w.name}</div>
                <div className="champion-score">{w.total} points</div>
                <div className="champion-members">
                  {w.leader && <span className="member-pill leader"><Crown size={16} /> {w.leader}</span>}
                  {w.members.map((m) => <span key={m} className="member-pill">{m}</span>)}
                </div>
                <div className="muted">Song Guess {w.song} · Dumb Charades {w.charades}</div>
              </div>
            ))}
          </div>
          {winners.length > 1 && <p className="center gold-text big-text">A tie at the top. Congratulations to all our champions.</p>}
          <p className="center merry">Merry Christmas &amp; a Happy New Year</p>

          {stage === 1 && (
            <div className="center"><button className="btn ghost big" onClick={() => setStage(2)}>Show Runners-up &amp; Full Leaderboard</button></div>
          )}
        </>
      )}

      {stage >= 2 && (
        <>
          <div className="runners">
            {second.length > 0 && (
              <div className="runner silver">
                <Medal size={36} /> <div><div className="muted small">SECOND PLACE</div><b>{second.map((r) => r.name).join(' & ')}</b> · {second[0].total} pts</div>
              </div>
            )}
            {third.length > 0 && (
              <div className="runner bronze">
                <Medal size={36} /> <div><div className="muted small">THIRD PLACE</div><b>{third.map((r) => r.name).join(' & ')}</b> · {third[0].total} pts</div>
              </div>
            )}
          </div>
          <div className="card"><LeaderboardTable showMembers /></div>
          <div className="center row gap center-row">
            <button className="btn gold" onClick={() => celebrate(5000)}><Sparkles size={18} /> More Confetti!</button>
            <button className="btn ghost" onClick={() => setStage(0)}><RotateCcw size={18} /> Replay Announcement</button>
          </div>
        </>
      )}
    </div>
  );
}

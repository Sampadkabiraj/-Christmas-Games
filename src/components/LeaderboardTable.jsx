import { Crown, Medal } from 'lucide-react';
import { leaderboard } from '../selectors.js';
import { useStore } from '../store.jsx';

export default function LeaderboardTable({ highlight = 'total', compact = false, showMembers = false }) {
  const { state } = useStore();
  const rows = leaderboard(state);
  return (
    <table className={`lb-table ${compact ? 'compact' : ''}`}>
      <thead>
        <tr>
          <th>Rank</th>
          <th>Team</th>
          {(!compact || highlight === 'song') && <th className={highlight === 'song' ? 'hl' : ''}>{compact ? 'Score' : 'Song Guess'}</th>}
          {(!compact || highlight === 'charades') && <th className={highlight === 'charades' ? 'hl' : ''}>{compact ? 'Score' : 'Dumb Charades'}</th>}
          <th className={highlight === 'total' ? 'hl' : ''}>Total</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.idx} className={r.total > 0 && r.rank <= 3 ? `place-${r.rank}` : ''}>
            <td className="rank">
              {r.total > 0 && r.rank === 1 ? <Crown size={22} /> : r.total > 0 && r.rank <= 3 ? <Medal size={20} /> : null}
              <span>{r.rank}</span>
            </td>
            <td>
              <div className="lb-team">{r.name}</div>
              {r.leader && <div className="lb-sub">{compact ? r.leader : `Leader: ${r.leader}`}</div>}
              {showMembers && r.members.length > 0 && <div className="lb-sub">{r.members.join(', ')}</div>}
            </td>
            {(!compact || highlight === 'song') && <td className="num">{r.song}</td>}
            {(!compact || highlight === 'charades') && <td className="num">{r.charades}</td>}
            <td className="num total">{r.total}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

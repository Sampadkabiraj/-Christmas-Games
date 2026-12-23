import { Shuffle, Music, Clapperboard, Users, Trophy, Crown, Settings2, CheckCircle2, ArrowRight } from 'lucide-react';
import { useStore, TEAM_COUNT, teamSizes, sizesLabel } from '../store.jsx';
import { charadesDone, gamesCompleted, roundsPerTeam, songDone, teamsCompletedCount, teamsDone } from '../selectors.js';

function Stat({ label, value, sub, warn }) {
  return (
    <div className={`stat ${warn ? 'warn' : ''}`}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export default function Dashboard() {
  const { state } = useStore();
  const empCount = state.employees.length;
  const selected = teamsCompletedCount(state);
  const songRounds = state.song.rounds.length;
  const chRounds = state.charades.rounds.length;
  const songTarget = state.settings.songRoundsPerTeam * TEAM_COUNT;
  const chTarget = state.settings.charadesRoundsPerTeam * TEAM_COUNT;
  const done = gamesCompleted(state);

  const games = [
    {
      n: 1, to: 'teams', icon: Shuffle, title: 'Random Team Selection', cls: 'red',
      desc: `${TEAM_COUNT} leaders, each joined by random teammates. Shuffle, reveal, celebrate!`,
      status: teamsDone(state) ? 'Completed' : state.teams.started ? `${selected}/${TEAM_COUNT} teams revealed` : state.leaders.length ? `${state.leaders.length}/${TEAM_COUNT} leaders chosen` : 'Not started',
      done: teamsDone(state),
    },
    {
      n: 2, to: 'songs', icon: Music, title: 'Bollywood Song Guess', cls: 'green',
      desc: '5 seconds of music, 15 seconds to guess. +10 song, +5 movie bonus.',
      status: songDone(state) ? 'Completed' : songRounds ? `${songRounds}/${songTarget} rounds played` : 'Not started',
      done: songDone(state),
      progress: roundsPerTeam(state.song.rounds),
    },
    {
      n: 3, to: 'charades', icon: Clapperboard, title: 'Bollywood Dumb Charades', cls: 'gold',
      desc: 'Draw a secret movie chit and act it out in 120 seconds. No talking!',
      status: charadesDone(state) ? 'Completed' : chRounds ? `${chRounds}/${chTarget} rounds played` : 'Not started',
      done: charadesDone(state),
    },
  ];

  return (
    <div className="page">
      <section className="stats">
        <Stat label="Total Employees" value={empCount} sub={empCount < TEAM_COUNT * 2 ? 'Too few players' : 'Hosts not included'} warn={empCount < TEAM_COUNT * 2} />
        <Stat label="Total Teams" value={TEAM_COUNT} />
        <Stat
          label="Members Per Team"
          value={(() => { const s = teamSizes(empCount); return s[0] === s[TEAM_COUNT - 1] ? s[0] : `${s[TEAM_COUNT - 1]}–${s[0]}`; })()}
          sub={empCount >= TEAM_COUNT ? sizesLabel(empCount) : ''}
        />
        <Stat label="Teams Selected" value={`${selected}/${TEAM_COUNT}`} />
        <Stat label="Games Completed" value={`${done}/3`} />
      </section>

      <section className="game-cards">
        {games.map((g) => (
          <a key={g.n} href={`#/${g.to}`} className={`game-card ${g.cls}`}>
            <div className="game-num">GAME {g.n}</div>
            <div className="game-icon"><g.icon size={56} /></div>
            <h2>{g.title}</h2>
            <p>{g.desc}</p>
            <div className={`game-status ${g.done ? 'done' : ''}`}>
              {g.done && <CheckCircle2 size={18} />} {g.status}
            </div>
            <span className="btn gold play-btn">Play <ArrowRight size={18} /></span>
          </a>
        ))}
      </section>

      <section className="quick-links">
        <a href="#/employees" className="quick"><Users /> Players</a>
        <a href="#/leaderboard" className="quick"><Trophy /> Live Leaderboard</a>
        <a href="#/host" className="quick"><Settings2 /> Host Control Panel</a>
        <a href="#/winner" className="quick"><Crown /> Final Winner</a>
      </section>
    </div>
  );
}

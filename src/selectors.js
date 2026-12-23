import { teamCountOf } from './store.jsx';

export function empMap(state) {
  return new Map(state.employees.map((e) => [e.id, e.name]));
}

/** Display info for each team (works before teams are selected too). */
export function teamInfo(state) {
  const names = empMap(state);
  return Array.from({ length: teamCountOf(state) }, (_, i) => {
    const t = state.teams.list[i];
    const leaderId = t ? t.leaderId : state.leaders[i];
    return {
      idx: i,
      name: state.teamNames[i] || `Team ${i + 1}`,
      leader: leaderId ? names.get(leaderId) || '—' : null,
      members: t ? t.members.map((id) => names.get(id) || '—') : [],
      status: t ? t.status : 'pending',
    };
  });
}

export const teamsDone = (state) =>
  state.teams.started && state.teams.list.length === teamCountOf(state) && state.teams.list.every((t) => t.status === 'completed');

export const teamsCompletedCount = (state) => state.teams.list.filter((t) => t.status === 'completed').length;

export function roundsPerTeam(rounds, t) {
  const c = Array(t).fill(0);
  rounds.forEach((r) => { if (r.team < t) c[r.team] += 1; });
  return c;
}

export const songDone = (state) =>
  state.song.forcedComplete || roundsPerTeam(state.song.rounds, teamCountOf(state)).every((n) => n >= state.settings.songRoundsPerTeam);

export const charadesDone = (state) =>
  state.charades.forcedComplete || roundsPerTeam(state.charades.rounds, teamCountOf(state)).every((n) => n >= state.settings.charadesRoundsPerTeam);

export const gamesCompleted = (state) => [teamsDone(state), songDone(state), charadesDone(state)].filter(Boolean).length;

/** Leaderboard sorted by total, with competition ranking (ties share a rank). */
export function leaderboard(state) {
  const info = teamInfo(state);
  const rows = info.map((t) => {
    const song = state.scores.song[t.idx] || 0;
    const charades = state.scores.charades[t.idx] || 0;
    return { ...t, song, charades, total: song + charades };
  });
  rows.sort((a, b) => b.total - a.total || b.song - a.song || a.idx - b.idx);
  let rank = 0;
  rows.forEach((r, i) => {
    if (i === 0 || r.total !== rows[i - 1].total) rank = i + 1;
    r.rank = rank;
  });
  return rows;
}

/** Current round (1-based) = lowest number of rounds any team has played, plus one. */
export function currentRound(rounds, total, t) {
  const c = roundsPerTeam(rounds, t);
  return Math.min(total, Math.min(...c) + 1);
}

export const fmtSec = (ms) => Math.ceil(ms / 1000);

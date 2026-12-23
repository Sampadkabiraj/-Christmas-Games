import { createContext, useContext, useEffect, useReducer, useRef } from 'react';
import { DEFAULT_SONGS } from './data/songs.js';
import { DEFAULT_MOVIES } from './data/movies.js';
import { DEFAULT_EMPLOYEES, ROSTER_VERSION, HOSTS } from './data/employees.js';
import {
  CHARADES_MS, GUESS_MS, MUSIC_MS, isRunning, pauseTimer, resumeTimer, startTimer, stopTimer,
} from './lib/timer.js';

// The host decides the number of teams on the spot (before team selection starts).
export const DEFAULT_TEAM_COUNT = 9;
export const MIN_TEAMS = 2;
export const MAX_TEAMS = 20;

/** Number of teams in play: one name slot per team. */
export const teamCountOf = (state) => state.teamNames.length;

/** How N people split into t teams as evenly as possible, e.g. 26 into 9 → [3,3,3,3,3,3,3,3,2]. */
export function teamSizes(n, t) {
  const base = Math.floor(n / t);
  const extra = n % t;
  return Array.from({ length: t }, (_, i) => base + (i < extra ? 1 : 0));
}

/** Human summary, e.g. "5 teams of 4 and 2 teams of 3". */
export function sizesLabel(n, t) {
  const sizes = teamSizes(n, t);
  const big = sizes[0];
  const nBig = sizes.filter((x) => x === big).length;
  if (nBig === t) return `${t} team${t === 1 ? '' : 's'} of ${big}`;
  return `${nBig} team${nBig === 1 ? '' : 's'} of ${big} and ${t - nBig} team${t - nBig === 1 ? '' : 's'} of ${big - 1}`;
}

const fitScores = (arr, t) => Array.from({ length: t }, (_, i) => Number(arr?.[i]) || 0);
export const POINTS_CORRECT = 10;
export const POINTS_BONUS = 5;

const STORAGE_KEY = 'xmas-game-night-2026-v1';

const zeros = (t) => Array(t).fill(0);

const freshSong = () => ({
  team: 0, songId: null, phase: 'idle', timer: null, bonus: false, result: null,
  rounds: [], interrupted: false, forcedComplete: false,
});

const freshCharades = () => ({
  team: 0, movieId: null, phase: 'idle', timer: null, hidden: false, bonus: false, result: null,
  rounds: [], interrupted: false, forcedComplete: false,
});

const freshTeams = () => ({ started: false, list: [], activeTeam: null, shuffle: null });

export function initialState() {
  return {
    version: 3,
    rosterVersion: ROSTER_VERSION,
    settingsVersion: 2,
    employees: DEFAULT_EMPLOYEES.map((e) => ({ ...e })),
    leaders: [],
    teamNames: Array.from({ length: DEFAULT_TEAM_COUNT }, (_, i) => `Team ${i + 1}`),
    teams: freshTeams(),
    songs: DEFAULT_SONGS.map((s) => ({ ...s })),
    movies: DEFAULT_MOVIES.map((m) => ({ ...m })),
    scores: { song: zeros(DEFAULT_TEAM_COUNT), charades: zeros(DEFAULT_TEAM_COUNT) },
    settings: { host: HOSTS.join(' & '), replayUsedSongs: false, songRoundsPerTeam: 5, charadesRoundsPerTeam: 3, sound: true },
    song: freshSong(),
    charades: freshCharades(),
  };
}

function loadState() {
  const base = initialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    // Older saved data used a different song list and round setup: start fresh.
    if (saved.version !== 3) return { ...base, employees: base.employees };
    // Unreadable team setup: keep the players, start the rest fresh.
    if (!Array.isArray(saved.teamNames) || saved.teamNames.length < MIN_TEAMS || saved.teamNames.length > MAX_TEAMS) return { ...base, employees: saved.employees || base.employees };
    const s = {
      ...base,
      ...saved,
      teams: { ...base.teams, ...saved.teams },
      scores: { ...base.scores, ...saved.scores },
      settings: { ...base.settings, ...saved.settings },
      song: { ...base.song, ...saved.song },
      charades: { ...base.charades, ...saved.charades },
    };
    // Score rows always match the number of teams.
    const t = saved.teamNames.length;
    s.scores = { song: fitScores(s.scores.song, t), charades: fitScores(s.scores.charades, t) };
    // Pick up a changed default roster once; after that, players the host added or removed are kept.
    if (!s.teams.started && s.rosterVersion !== ROSTER_VERSION) {
      s.employees = DEFAULT_EMPLOYEES.map((e) => ({ ...e }));
      s.leaders = s.leaders.filter((id) => s.employees.some((e) => e.id === id));
      s.rosterVersion = ROSTER_VERSION;
    }
    // Dumb Charades went from 5 to 3 rounds per team: apply that once to saved settings.
    if (saved.settingsVersion !== base.settingsVersion) {
      s.settings = { ...s.settings, charadesRoundsPerTeam: base.settings.charadesRoundsPerTeam };
      s.settingsVersion = base.settingsVersion;
    }
    // Fill in default video links for songs the host has not given a source yet.
    s.songs = s.songs.map((x) => { const d = DEFAULT_SONGS.find((y) => y.id === x.id); return !x.videoUrl && d?.videoUrl ? { ...x, videoUrl: d.videoUrl } : x; });
    // A refresh during a live round: freeze the clock and flag it so the host can resume.
    if (isRunning(s.song.timer)) s.song = { ...s.song, timer: pauseTimer(s.song.timer), interrupted: true };
    if (s.song.buffering) s.song = { ...s.song, buffering: false, interrupted: true };
    if (isRunning(s.charades.timer)) s.charades = { ...s.charades, timer: pauseTimer(s.charades.timer), interrupted: true };
    return s;
  } catch {
    return base;
  }
}

/** Teamwise order: the next team (after `cur`) that has played the fewest rounds. */
function nextTeamInOrder(rounds, cur, t) {
  const counts = Array(t).fill(0);
  rounds.forEach((r) => { if (r.team < t) counts[r.team] += 1; });
  const min = Math.min(...counts);
  for (let k = 1; k <= t; k++) {
    const i = (cur + k) % t;
    if (counts[i] === min) return i;
  }
  return (cur + 1) % t;
}

const norm = (n) => n.trim().replace(/\s+/g, ' ');
const key = (n) => norm(n).toLowerCase();

export function assignedIds(state) {
  const set = new Set(state.teams.started ? state.leaders : []);
  state.teams.list.forEach((t) => t.members.forEach((m) => set.add(m)));
  return set;
}

export function availablePool(state) {
  const leaders = new Set(state.leaders);
  const taken = assignedIds(state);
  return state.employees.filter((e) => !leaders.has(e.id) && !taken.has(e.id)).map((e) => e.id);
}

function setScore(state, game, idx, fn) {
  const arr = [...state.scores[game]];
  arr[idx] = fn(arr[idx] || 0);
  return { ...state, scores: { ...state.scores, [game]: arr } };
}

function reducer(state, a) {
  const now = a.now ?? Date.now();
  switch (a.type) {
    // ---------------------------------------------------------------- timers
    case 'TICK': {
      let s = state;
      const st = s.song.timer;
      if (isRunning(st) && st.endAt <= now) {
        if (s.song.phase === 'music') {
          // Music stops exactly on time and the guessing timer starts straight away.
          s = { ...s, song: { ...s.song, phase: 'guess', interrupted: false, timer: startTimer(GUESS_MS, now) } };
        } else if (s.song.phase === 'guess') {
          s = { ...s, song: { ...s.song, phase: 'timeup', timer: { ...st, endAt: null, remaining: 0 } } };
        }
      }
      const ct = s.charades.timer;
      if (isRunning(ct) && ct.endAt <= now && s.charades.phase === 'performing') {
        s = { ...s, charades: { ...s.charades, phase: 'timeup', timer: { ...ct, endAt: null, remaining: 0 } } };
      }
      return s;
    }

    // ------------------------------------------------------------- employees
    case 'ADD_EMPLOYEES': {
      const existing = new Set(state.employees.map((e) => key(e.name)));
      const add = [];
      a.names.forEach((n, i) => {
        const nn = norm(n);
        if (!nn || existing.has(key(nn))) return;
        existing.add(key(nn));
        add.push({ id: `e_${now.toString(36)}_${i}_${Math.random().toString(36).slice(2, 6)}`, name: nn });
      });
      return { ...state, employees: [...state.employees, ...add] };
    }
    case 'RENAME_EMPLOYEE': {
      const nn = norm(a.name);
      if (!nn) return state;
      if (state.employees.some((e) => e.id !== a.id && key(e.name) === key(nn))) return state;
      return { ...state, employees: state.employees.map((e) => (e.id === a.id ? { ...e, name: nn } : e)) };
    }
    case 'DELETE_EMPLOYEE': {
      if (state.teams.started) return state;
      return {
        ...state,
        employees: state.employees.filter((e) => e.id !== a.id),
        leaders: state.leaders.filter((id) => id !== a.id),
      };
    }
    case 'CLEAR_EMPLOYEES':
      if (state.teams.started) return state;
      return { ...state, employees: [], leaders: [] };
    case 'RESTORE_DEFAULT_EMPLOYEES':
      if (state.teams.started) return state;
      return { ...state, employees: DEFAULT_EMPLOYEES.map((e) => ({ ...e })), leaders: [] };

    // --------------------------------------------------------------- leaders
    case 'TOGGLE_LEADER': {
      if (state.teams.started) return state;
      if (state.leaders.includes(a.id)) return { ...state, leaders: state.leaders.filter((x) => x !== a.id) };
      if (state.leaders.length >= teamCountOf(state)) return state;
      return { ...state, leaders: [...state.leaders, a.id] };
    }
    case 'MOVE_LEADER': {
      if (state.teams.started) return state;
      const l = [...state.leaders];
      const j = a.index + a.dir;
      if (j < 0 || j >= l.length) return state;
      [l[a.index], l[j]] = [l[j], l[a.index]];
      return { ...state, leaders: l };
    }
    case 'CLEAR_LEADERS':
      if (state.teams.started) return state;
      return { ...state, leaders: [] };
    case 'START_TEAM_SELECTION': {
      if (state.leaders.length !== teamCountOf(state) || state.teams.started) return state;
      return {
        ...state,
        teams: {
          started: true,
          activeTeam: 0,
          shuffle: null,
          list: state.leaders.map((leaderId) => ({ leaderId, members: [], status: 'pending', revealedAt: null })),
        },
      };
    }

    // ----------------------------------------------------------------- teams
    case 'SELECT_TEAM': {
      const t = state.teams.list[a.idx];
      if (!t) return state;
      return { ...state, teams: { ...state.teams, activeTeam: a.idx } };
    }
    case 'SHUFFLE_TEAM': {
      const t = state.teams.list[a.idx];
      if (!t || t.status === 'completed') return state;
      const avail = new Set(availablePool(state));
      const pool = a.pool.filter((id) => avail.has(id));
      if (pool.length !== avail.size) return state; // stale shuffle
      const list = state.teams.list.map((x, i) => {
        if (i === a.idx) return { ...x, status: 'shuffled' };
        return x.status === 'shuffled' ? { ...x, status: 'pending' } : x;
      });
      return { ...state, teams: { ...state.teams, list, activeTeam: a.idx, shuffle: { teamIdx: a.idx, pool } } };
    }
    case 'REVEAL_TEAM': {
      const t = state.teams.list[a.idx];
      if (!t || t.status !== 'shuffled' || state.teams.shuffle?.teamIdx !== a.idx) return state;
      const avail = new Set(availablePool(state));
      const members = a.members.filter((id) => avail.has(id));
      if (new Set(members).size !== members.length || members.length !== a.members.length) return state;
      const list = state.teams.list.map((x, i) =>
        i === a.idx ? { ...x, members, status: 'completed', revealedAt: now } : x,
      );
      return { ...state, teams: { ...state.teams, list, shuffle: null } };
    }
    case 'RENAME_TEAM': {
      const names = [...state.teamNames];
      names[a.idx] = norm(a.name) || `Team ${a.idx + 1}`;
      return { ...state, teamNames: names };
    }
    case 'RESET_TEAMS':
      return { ...state, teams: freshTeams() };
    case 'SET_TEAM_COUNT': {
      // Only before team selection starts. Names typed for existing teams are kept.
      if (state.teams.started) return state;
      const t = Math.max(MIN_TEAMS, Math.min(MAX_TEAMS, Math.round(Number(a.count) || 0)));
      if (t === teamCountOf(state)) return state;
      return {
        ...state,
        teamNames: Array.from({ length: t }, (_, i) => state.teamNames[i] || `Team ${i + 1}`),
        leaders: state.leaders.slice(0, t),
        scores: { song: fitScores(state.scores.song, t), charades: fitScores(state.scores.charades, t) },
        song: state.song.team >= t ? { ...state.song, team: 0 } : state.song,
        charades: state.charades.team >= t ? { ...state.charades, team: 0 } : state.charades,
      };
    }

    // ---------------------------------------------------------------- scores
    case 'ADJUST_SCORE':
      return setScore(state, a.game, a.idx, (v) => v + a.delta);
    case 'SET_SCORE':
      return setScore(state, a.game, a.idx, () => Number(a.value) || 0);
    case 'RESET_SCORES':
      return { ...state, scores: { song: zeros(teamCountOf(state)), charades: zeros(teamCountOf(state)) } };

    case 'SET_SETTING':
      return { ...state, settings: { ...state.settings, [a.key]: a.value } };

    // ------------------------------------------------------------ song guess
    case 'SONG_SET_TEAM':
      if (!['idle', 'judged'].includes(state.song.phase)) return state;
      return { ...state, song: { ...state.song, team: a.idx, phase: 'idle', songId: null, result: null, timer: null, bonus: false } };
    case 'SONG_SELECT': {
      if (state.song.phase !== 'idle') return state;
      const sg = state.songs.find((x) => x.id === a.songId);
      if (!sg || (sg.used && !state.settings.replayUsedSongs)) return state;
      return { ...state, song: { ...state.song, songId: a.songId } };
    }
    case 'SONG_START_ROUND': {
      // The song is picked at random by the caller (a.songId).
      const songId = a.songId ?? state.song.songId;
      const sg = state.songs.find((x) => x.id === songId);
      if (state.song.phase !== 'idle' || !sg || (sg.used && !state.settings.replayUsedSongs)) return state;
      return { ...state, song: { ...state.song, songId, buffering: false, phase: 'ready', timer: null, bonus: false, result: null, interrupted: false } };
    }
    case 'SONG_CHANGE': {
      // Swap the current song for another random one and get ready to play it.
      if (!['ready', 'music', 'stopped', 'guess', 'timeup'].includes(state.song.phase)) return state;
      const sg = state.songs.find((x) => x.id === a.songId);
      if (!sg || (sg.used && !state.settings.replayUsedSongs)) return state;
      return { ...state, song: { ...state.song, songId: a.songId, phase: 'ready', buffering: false, timer: null, bonus: false, result: null, interrupted: false } };
    }
    case 'SONG_PLAY': {
      if (!['ready', 'stopped'].includes(state.song.phase)) return state;
      return {
        ...state,
        songs: state.songs.map((x) => (x.id === state.song.songId ? { ...x, used: true } : x)),
        // The 5-second clock starts only once the player reports real playback (SONG_STARTED),
        // so buffering never eats into the clip.
        song: { ...state.song, phase: 'music', timer: { duration: MUSIC_MS, endAt: null, remaining: MUSIC_MS }, buffering: true, interrupted: false },
      };
    }
    case 'SONG_STARTED':
      if (state.song.phase !== 'music' || !state.song.buffering) return state;
      return { ...state, song: { ...state.song, buffering: false, timer: startTimer(MUSIC_MS, now) } };
    case 'SONG_STOP':
      // Host cut the hint short: guessing starts right away.
      if (state.song.phase !== 'music') return state;
      return { ...state, song: { ...state.song, phase: 'guess', buffering: false, interrupted: false, timer: startTimer(GUESS_MS, now) } };
    case 'SONG_START_GUESS':
      // Guessing starts only after the hint has stopped playing.
      if (state.song.phase !== 'stopped') return state;
      return { ...state, song: { ...state.song, phase: 'guess', buffering: false, timer: startTimer(GUESS_MS, now), interrupted: false } };
    case 'SONG_TOGGLE_BONUS':
      return { ...state, song: { ...state.song, bonus: !state.song.bonus } };
    case 'SONG_JUDGE': {
      const sg = state.song;
      if (!['music', 'stopped', 'guess', 'timeup'].includes(sg.phase)) return state;
      const points = a.correct ? POINTS_CORRECT + (sg.bonus ? POINTS_BONUS : 0) : 0;
      const s2 = setScore(state, 'song', sg.team, (v) => v + points);
      const round = { team: sg.team, songId: sg.songId, correct: a.correct, bonus: a.correct && sg.bonus, points, at: now };
      return {
        ...s2,
        songs: s2.songs.map((x) => (x.id === sg.songId ? { ...x, used: true } : x)),
        song: { ...sg, phase: 'judged', buffering: false, timer: stopTimer(sg.timer, now), result: { correct: a.correct, points }, rounds: [...sg.rounds, round], interrupted: false },
      };
    }
    case 'SONG_SKIP':
      return { ...state, song: { ...state.song, buffering: false, phase: 'idle', songId: null, timer: null, bonus: false, result: null, interrupted: false } };
    case 'SONG_NEXT_TEAM': {
      const team = a.idx ?? nextTeamInOrder(state.song.rounds, state.song.team, teamCountOf(state));
      return { ...state, song: { ...state.song, buffering: false, team, phase: 'idle', songId: null, timer: null, bonus: false, result: null, interrupted: false } };
    }
    case 'SONG_RESET_ROUND':
      if (!state.song.songId) return state;
      return { ...state, song: { ...state.song, buffering: false, phase: 'ready', timer: null, bonus: false, result: null, interrupted: false } };
    case 'SONG_PAUSE':
      return { ...state, song: { ...state.song, timer: pauseTimer(state.song.timer, now) } };
    case 'SONG_RESUME':
      return { ...state, song: { ...state.song, buffering: false, timer: resumeTimer(state.song.timer, now), interrupted: false } };
    case 'SONG_MARK_COMPLETE':
      return { ...state, song: { ...state.song, forcedComplete: a.value } };
    case 'SONG_RESET_GAME':
      return {
        ...state,
        song: freshSong(),
        songs: state.songs.map((x) => ({ ...x, used: false })),
        scores: { ...state.scores, song: zeros(teamCountOf(state)) },
      };
    case 'SONG_UPSERT': {
      const exists = state.songs.some((x) => x.id === a.song.id);
      const songs = exists
        ? state.songs.map((x) => (x.id === a.song.id ? { ...x, ...a.song } : x))
        : [...state.songs, { used: false, videoUrl: '', audioName: '', startAt: 0, ...a.song, no: Math.max(0, ...state.songs.map((x) => x.no || 0)) + 1 }];
      return { ...state, songs };
    }
    case 'SONG_DELETE':
      if (state.song.songId === a.id && state.song.phase !== 'idle') return state;
      return {
        ...state,
        songs: state.songs.filter((x) => x.id !== a.id),
        song: state.song.songId === a.id ? { ...state.song, songId: null } : state.song,
      };
    case 'SONG_SET_USED':
      return { ...state, songs: state.songs.map((x) => (x.id === a.id ? { ...x, used: a.used } : x)) };
    case 'SONGS_RESET_USED':
      return { ...state, songs: state.songs.map((x) => ({ ...x, used: false })) };
    case 'SONGS_RESTORE_DEFAULT':
      // Keep any music sources already attached to the original songs.
      return { ...state, songs: DEFAULT_SONGS.map((x) => { const old = state.songs.find((o) => o.id === x.id); return { ...x, audioName: old?.audioName || '', videoUrl: old?.videoUrl || '', startAt: old?.startAt || 0 }; }), song: { ...state.song, songId: state.song.phase === 'idle' ? null : state.song.songId } };

    // -------------------------------------------------------- dumb charades
    case 'CH_SET_TEAM':
      if (!['idle', 'judged'].includes(state.charades.phase)) return state;
      return { ...state, charades: { ...state.charades, team: a.idx, phase: 'idle', movieId: null, result: null, timer: null, hidden: false, bonus: false } };
    case 'CH_DRAW': {
      if (state.charades.phase !== 'idle') return state;
      const mv = state.movies.find((x) => x.id === a.movieId);
      if (!mv || mv.used) return state;
      return {
        ...state,
        // Mark the chit used the moment it is drawn, so it can never be drawn twice.
        movies: state.movies.map((x) => (x.id === a.movieId ? { ...x, used: true } : x)),
        charades: { ...state.charades, movieId: a.movieId, phase: 'drawn', timer: null, hidden: false, bonus: false, result: null, interrupted: false },
      };
    }
    case 'CH_CHANGE': {
      // Before the reveal nobody has seen the chit, so it goes back into the pool.
      if (state.charades.phase !== 'drawn') return state;
      const mv = state.movies.find((x) => x.id === a.movieId);
      if (!mv || mv.used) return state;
      const old = state.charades.movieId;
      return {
        ...state,
        movies: state.movies.map((x) => (x.id === a.movieId ? { ...x, used: true } : x.id === old ? { ...x, used: false } : x)),
        charades: { ...state.charades, movieId: a.movieId },
      };
    }
    case 'CH_REVEAL':
      if (state.charades.phase !== 'drawn') return state;
      return { ...state, charades: { ...state.charades, phase: 'performing', hidden: false, timer: startTimer(CHARADES_MS, now), interrupted: false } };
    case 'CH_TOGGLE_HIDE':
      return { ...state, charades: { ...state.charades, hidden: !state.charades.hidden } };
    case 'CH_SET_BONUS':
      return { ...state, charades: { ...state.charades, bonus: a.value } };
    case 'CH_JUDGE': {
      const c = state.charades;
      if (!['performing', 'timeup'].includes(c.phase)) return state;
      const bonus = !!(a.bonus ?? c.bonus);
      const points = a.correct ? POINTS_CORRECT + (bonus ? POINTS_BONUS : 0) : 0;
      const s2 = setScore(state, 'charades', c.team, (v) => v + points);
      const round = { team: c.team, movieId: c.movieId, correct: a.correct, bonus: a.correct && bonus, points, at: now, elapsedMs: a.elapsedMs };
      return {
        ...s2,
        charades: { ...c, phase: 'judged', bonus, timer: stopTimer(c.timer, now), hidden: false, result: { correct: a.correct, points }, rounds: [...c.rounds, round], interrupted: false },
      };
    }
    case 'CH_SKIP':
      return { ...state, charades: { ...state.charades, phase: 'idle', movieId: null, timer: null, hidden: false, bonus: false, result: null, interrupted: false } };
    case 'CH_NEXT_TEAM': {
      const team = a.idx ?? nextTeamInOrder(state.charades.rounds, state.charades.team, teamCountOf(state));
      return { ...state, charades: { ...state.charades, team, phase: 'idle', movieId: null, timer: null, hidden: false, bonus: false, result: null, interrupted: false } };
    }
    case 'CH_RESET_ROUND':
      if (!state.charades.movieId) return state;
      return { ...state, charades: { ...state.charades, phase: 'drawn', timer: null, hidden: false, bonus: false, result: null, interrupted: false } };
    case 'CH_PAUSE':
      return { ...state, charades: { ...state.charades, timer: pauseTimer(state.charades.timer, now) } };
    case 'CH_RESUME':
      return { ...state, charades: { ...state.charades, timer: resumeTimer(state.charades.timer, now), interrupted: false } };
    case 'CH_MARK_COMPLETE':
      return { ...state, charades: { ...state.charades, forcedComplete: a.value } };
    case 'CH_RESET_GAME':
      return {
        ...state,
        charades: freshCharades(),
        movies: state.movies.map((x) => ({ ...x, used: false })),
        scores: { ...state.scores, charades: zeros(teamCountOf(state)) },
      };
    case 'MOVIE_UPSERT': {
      const exists = state.movies.some((x) => x.id === a.movie.id);
      const movies = exists
        ? state.movies.map((x) => (x.id === a.movie.id ? { ...x, ...a.movie } : x))
        : [...state.movies, { used: false, ...a.movie, no: Math.max(0, ...state.movies.map((x) => x.no || 0)) + 1 }];
      return { ...state, movies };
    }
    case 'MOVIE_DELETE':
      if (state.charades.movieId === a.id && state.charades.phase !== 'idle' && state.charades.phase !== 'judged') return state;
      return { ...state, movies: state.movies.filter((x) => x.id !== a.id) };
    case 'MOVIE_SET_USED':
      return { ...state, movies: state.movies.map((x) => (x.id === a.id ? { ...x, used: a.used } : x)) };
    case 'MOVIES_RESET_USED': {
      // Return to idle if a chit is mid-round, so nothing references a now-unused chit.
      const midRound = state.charades.phase !== 'idle' && state.charades.phase !== 'judged';
      return {
        ...state,
        movies: state.movies.map((x) => ({ ...x, used: false })),
        charades: midRound ? { ...state.charades, phase: 'idle', movieId: null, timer: null, hidden: false } : state.charades,
      };
    }
    case 'MOVIES_RESTORE_DEFAULT':
      return { ...state, movies: DEFAULT_MOVIES.map((x) => ({ ...x })), charades: { ...state.charades, phase: 'idle', movieId: null, timer: null } };

    // --------------------------------------------------------------- global
    case 'RESET_EVENT': {
      // Keep the lists the host typed in (employees, songs, movies, team names); clear all progress.
      const base = initialState();
      return {
        ...base,
        employees: state.employees,
        teamNames: state.teamNames,
        scores: { song: zeros(teamCountOf(state)), charades: zeros(teamCountOf(state)) },
        settings: state.settings,
        songs: state.songs.map((x) => ({ ...x, used: false })),
        movies: state.movies.map((x) => ({ ...x, used: false })),
      };
    }
    case 'FACTORY_RESET':
      return initialState();
    default:
      return state;
  }
}

const StoreCtx = createContext(null);

export function StoreProvider({ children }) {
  const [state, rawDispatch] = useReducer(reducer, undefined, loadState);
  const dispatch = useRef((action) => rawDispatch({ now: Date.now(), ...action })).current;

  // Persist every change.
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { /* storage full/blocked */ }
  }, [state]);

  // One global clock drives phase transitions (music → guessing → time's up) even
  // when the host is on another page. The reducer returns the same object when
  // nothing expired, so this causes no re-renders.
  useEffect(() => {
    const id = setInterval(() => rawDispatch({ type: 'TICK', now: Date.now() }), 100);
    return () => clearInterval(id);
  }, []);

  return <StoreCtx.Provider value={{ state, dispatch }}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  return useContext(StoreCtx);
}

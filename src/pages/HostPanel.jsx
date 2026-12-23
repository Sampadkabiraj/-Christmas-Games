import { useState } from 'react';
import {
  Settings2, Users, Calculator, Music, Clapperboard, RotateCcw, Pause, Play, Plus, Trash2, Pencil, Check, X,
  Crown, Minus, AlertTriangle, Upload, FileAudio,
} from 'lucide-react';
import { useStore, teamCountOf } from '../store.jsx';
import { useDialogs } from '../components/Dialogs.jsx';
import TimerRing from '../components/TimerRing.jsx';
import { charadesDone, roundsPerTeam, songDone, teamInfo, teamsDone } from '../selectors.js';
import { isPaused, isRunning } from '../lib/timer.js';
import { youtubeId } from '../lib/youtube.js';
import { clearAudio, deleteAudio, matchFilesToSongs, putAudio } from '../lib/audioStore.js';
import { NAV } from '../components/Header.jsx';

const TABS = [
  { id: 'overview', label: 'Overview & Timers', icon: Settings2 },
  { id: 'teams', label: 'Teams', icon: Users },
  { id: 'scores', label: 'Scores', icon: Calculator },
  { id: 'songs', label: 'Songs', icon: Music },
  { id: 'movies', label: 'Movies', icon: Clapperboard },
  { id: 'resets', label: 'Resets', icon: RotateCcw },
];

function Overview() {
  const { state, dispatch } = useStore();
  const tc = teamCountOf(state);
  const s = state.song;
  const c = state.charades;
  const info = teamInfo(state);
  const set = (key, value) => dispatch({ type: 'SET_SETTING', key, value });
  return (
    <div className="host-grid">
      <div className="card">
        <h3>Navigate</h3>
        <div className="quick-nav">
          {NAV.filter((n) => n.to !== 'host').map(({ to, label, icon: Icon }) => (
            <a key={to} className="btn ghost" href={`#/${to}`}><Icon size={18} /> {label}</a>
          ))}
        </div>
      </div>

      <div className="card">
        <h3>Event Status</h3>
        <ul className="status-list">
          <li>{teamsDone(state) ? '●' : '○'} Game 1 · Team Selection — {state.teams.list.filter((t) => t.status === 'completed').length}/{tc} teams</li>
          <li>{songDone(state) ? '●' : '○'} Game 2 · Song Guess — {s.rounds.length} rounds</li>
          <li>{charadesDone(state) ? '●' : '○'} Game 3 · Dumb Charades — {c.rounds.length} rounds</li>
        </ul>
        <label className="switch"><input type="checkbox" checked={s.forcedComplete} onChange={(e) => dispatch({ type: 'SONG_MARK_COMPLETE', value: e.target.checked })} /> Mark Song Guess as completed</label>
        <label className="switch"><input type="checkbox" checked={c.forcedComplete} onChange={(e) => dispatch({ type: 'CH_MARK_COMPLETE', value: e.target.checked })} /> Mark Dumb Charades as completed</label>
      </div>

      <div className="card">
        <h3>Song Guess Timer</h3>
        <div className="row gap">
          <TimerRing timer={['music', 'stopped', 'guess', 'timeup'].includes(s.phase) ? s.timer : null} size={130} label={s.phase} beep={false} />
          <div className="col gap">
            <div><b>{info[s.team].name}</b> · phase: <i>{s.phase}</i></div>
            <div className="row gap wrap">
              <button className="btn ghost small" disabled={!isRunning(s.timer)} onClick={() => dispatch({ type: 'SONG_PAUSE' })}><Pause size={16} /> Pause</button>
              <button className="btn green small" disabled={!isPaused(s.timer)} onClick={() => dispatch({ type: 'SONG_RESUME' })}><Play size={16} /> Resume</button>
              <button className="btn ghost small" disabled={!s.songId || ['idle', 'ready'].includes(s.phase)} onClick={() => dispatch({ type: 'SONG_RESET_ROUND' })}><RotateCcw size={16} /> Reset round</button>
              <button className="btn ghost small" disabled={s.phase === 'idle' && !s.songId} onClick={() => dispatch({ type: 'SONG_SKIP' })}><X size={16} /> Skip song</button>
            </div>
            <small className="muted">Embedded music pauses/resumes with the timer only while the Song Guess page is open.</small>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Dumb Charades Timer</h3>
        <div className="row gap">
          <TimerRing timer={['performing', 'timeup'].includes(c.phase) ? c.timer : null} size={130} label={c.phase} beep={false} />
          <div className="col gap">
            <div><b>{info[c.team].name}</b> · phase: <i>{c.phase}</i></div>
            <div className="row gap wrap">
              <button className="btn ghost small" disabled={!isRunning(c.timer)} onClick={() => dispatch({ type: 'CH_PAUSE' })}><Pause size={16} /> Pause</button>
              <button className="btn green small" disabled={!isPaused(c.timer)} onClick={() => dispatch({ type: 'CH_RESUME' })}><Play size={16} /> Resume</button>
              <button className="btn ghost small" disabled={!['performing', 'timeup'].includes(c.phase)} onClick={() => dispatch({ type: 'CH_RESET_ROUND' })}><RotateCcw size={16} /> Reset round</button>
              <button className="btn ghost small" disabled={['idle', 'judged'].includes(c.phase)} onClick={() => dispatch({ type: 'CH_SKIP' })}><X size={16} /> Skip chit</button>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Settings</h3>
        <label className="switch"><input type="checkbox" checked={state.settings.replayUsedSongs} onChange={(e) => set('replayUsedSongs', e.target.checked)} /> Replay used songs</label>
        <label className="switch"><input type="checkbox" checked={state.settings.sound} onChange={(e) => set('sound', e.target.checked)} /> Sound effects</label>
        <label className="field">Song Guess rounds per team
          <input className="input" type="number" min={1} max={10} value={state.settings.songRoundsPerTeam} onChange={(e) => set('songRoundsPerTeam', Math.max(1, Math.min(10, Number(e.target.value) || 1)))} />
        </label>
        <label className="field">Dumb Charades rounds per team
          <input className="input" type="number" min={1} max={5} value={state.settings.charadesRoundsPerTeam} onChange={(e) => set('charadesRoundsPerTeam', Math.max(1, Math.min(5, Number(e.target.value) || 1)))} />
        </label>
      </div>
    </div>
  );
}

function TeamsTab() {
  const { state, dispatch } = useStore();
  const info = teamInfo(state);
  return (
    <div className="final-grid">
      {info.map((t) => (
        <div key={t.idx} className="final-team">
          <input className="input team-name-input" value={state.teamNames[t.idx]} onChange={(e) => dispatch({ type: 'RENAME_TEAM', idx: t.idx, name: e.target.value })} />
          <div className="final-leader"><Crown size={16} /> {t.leader || <i className="muted">No leader yet</i>}</div>
          <ul>{t.members.length ? t.members.map((m) => <li key={m}>{m}</li>) : <li className="muted">Members not revealed yet</li>}</ul>
          <div className="small muted">Status: {t.status}</div>
        </div>
      ))}
    </div>
  );
}

function ScoreCell({ game, idx }) {
  const { state, dispatch } = useStore();
  const v = state.scores[game][idx];
  return (
    <div className="score-cell">
      <button className="icon-btn" onClick={() => dispatch({ type: 'ADJUST_SCORE', game, idx, delta: -5 })}><Minus size={14} />5</button>
      <input className="input score-input" type="number" value={v} onChange={(e) => dispatch({ type: 'SET_SCORE', game, idx, value: e.target.value })} />
      <button className="icon-btn" onClick={() => dispatch({ type: 'ADJUST_SCORE', game, idx, delta: 5 })}><Plus size={14} />5</button>
      <button className="icon-btn" onClick={() => dispatch({ type: 'ADJUST_SCORE', game, idx, delta: 10 })}><Plus size={14} />10</button>
    </div>
  );
}

function ScoresTab() {
  const { state } = useStore();
  const tc = teamCountOf(state);
  const info = teamInfo(state);
  const songCounts = roundsPerTeam(state.song.rounds, tc);
  const chCounts = roundsPerTeam(state.charades.rounds, tc);
  return (
    <div className="card">
      <p className="muted">Manual adjustments apply instantly to the live leaderboard.</p>
      <table className="table">
        <thead><tr><th>Team</th><th>Song Guess</th><th>Dumb Charades</th><th className="right">Total</th></tr></thead>
        <tbody>
          {info.map((t) => (
            <tr key={t.idx}>
              <td><b>{t.name}</b><div className="small muted">{t.leader}</div></td>
              <td><ScoreCell game="song" idx={t.idx} /><div className="small muted">{songCounts[t.idx]} rounds</div></td>
              <td><ScoreCell game="charades" idx={t.idx} /><div className="small muted">{chCounts[t.idx]} rounds</div></td>
              <td className="right big-num">{state.scores.song[t.idx] + state.scores.charades[t.idx]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ListFilter({ value, onChange, counts }) {
  return (
    <div className="seg">
      {['all', 'unused', 'used'].map((f) => (
        <button key={f} className={value === f ? 'on' : ''} onClick={() => onChange(f)}>
          {f[0].toUpperCase() + f.slice(1)} ({counts[f]})
        </button>
      ))}
    </div>
  );
}

function SongsTab() {
  const { state, dispatch } = useStore();
  const { confirm, toast } = useDialogs();
  const [filter, setFilter] = useState('all');
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState(null); // song draft
  const songs = state.songs;
  const counts = { all: songs.length, used: songs.filter((s) => s.used).length, unused: songs.filter((s) => !s.used).length };
  const shown = songs.filter((s) => (filter === 'all' || (filter === 'used') === s.used)
    && (!q || `${s.title} ${s.movie}`.toLowerCase().includes(q.toLowerCase())));

  const bulkAudio = async (fileList) => {
    const files = [...fileList];
    if (!files.length) return;
    const { matches, unmatched } = matchFilesToSongs(files, songs);
    let ok = 0;
    for (const { file, song } of matches) {
      try { await putAudio(song.id, file); dispatch({ type: 'SONG_UPSERT', song: { id: song.id, audioName: file.name } }); ok++; } catch { /* skip */ }
    }
    toast(`Attached ${ok} audio file(s)${unmatched.length ? ` · ${unmatched.length} not matched: ${unmatched.slice(0, 3).join(', ')}${unmatched.length > 3 ? '…' : ''}` : ''}`, unmatched.length ? 'info' : 'success', 7000);
  };

  const attachOne = async (song, file) => {
    if (!file) return;
    try { await putAudio(song.id, file); dispatch({ type: 'SONG_UPSERT', song: { id: song.id, audioName: file.name } }); toast(`Audio attached to #${song.no}`); } catch { toast('Could not save audio', 'error'); }
  };

  const save = () => {
    if (!edit.title.trim() || !edit.movie.trim()) { toast('Song title and movie are required', 'error'); return; }
    if (edit.videoUrl && !youtubeId(edit.videoUrl)) { toast('Video URL is not a valid YouTube video link', 'error'); return; }
    const { isNew, ...draft } = edit; // eslint-disable-line no-unused-vars
    dispatch({ type: 'SONG_UPSERT', song: { ...draft, title: edit.title.trim(), movie: edit.movie.trim(), startAt: Math.max(0, Number(edit.startAt) || 0) } });
    setEdit(null);
  };

  return (
    <div className="card">
      <div className="row gap wrap">
        <ListFilter value={filter} onChange={setFilter} counts={counts} />
        <input className="input grow" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn green" onClick={() => setEdit({ id: `s_${Date.now().toString(36)}`, title: '', movie: '', videoUrl: '', startAt: 0, isNew: true })}><Plus size={18} /> Add song</button>
        <label className="btn gold">
          <Upload size={18} /> Bulk upload audio
          <input type="file" accept="audio/*" multiple hidden onChange={(e) => { bulkAudio(e.target.files); e.target.value = ''; }} />
        </label>
        <button className="btn ghost" onClick={async () => { if (await confirm({ title: 'Mark all songs as unused?', confirmText: 'Reset used' })) dispatch({ type: 'SONGS_RESET_USED' }); }}><RotateCcw size={18} /> Reset used</button>
      </div>
      <p className="muted small">
        Songs play <b>inside the app</b>. Give each song a music source: an <b>audio file</b> (best: works offline, stops exactly at 5 s) or a YouTube <b>video link</b> that plays embedded.
        Bulk upload matches files by number or title, e.g. <i>07 Aankh Marey.mp3</i> or <i>Kala Chashma.mp3</i>. “Start s” sets where the clip begins.
      </p>
      {edit && (
        <div className="edit-box">
          <input className="input" placeholder="Song title" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />
          <input className="input" placeholder="Movie" value={edit.movie} onChange={(e) => setEdit({ ...edit, movie: e.target.value })} />
          <input className="input grow" placeholder="YouTube video URL (optional)" value={edit.videoUrl} onChange={(e) => setEdit({ ...edit, videoUrl: e.target.value })} />
          <input className="input narrow" type="number" min={0} title="Start at (seconds)" placeholder="Start s" value={edit.startAt} onChange={(e) => setEdit({ ...edit, startAt: e.target.value })} />
          <button className="btn green" onClick={save}><Check size={18} /> Save</button>
          <button className="btn ghost" onClick={() => setEdit(null)}><X size={18} /></button>
        </div>
      )}
      <table className="table">
        <thead><tr><th>#</th><th>Song</th><th>Movie</th><th>Music source</th><th>Status</th><th className="right">Actions</th></tr></thead>
        <tbody>
          {shown.map((s) => (
            <tr key={s.id}>
              <td className="muted">{s.no}</td>
              <td>{s.title}</td>
              <td>{s.movie}</td>
              <td className="small">
                {s.audioName ? <span className="tag green" title={s.audioName}><FileAudio size={12} /> audio</span>
                  : youtubeId(s.videoUrl) ? <span className="tag green">video</span>
                  : <span className="tag red">none</span>}
                {s.startAt ? <span className="muted"> @{s.startAt}s</span> : null}
                <label className="icon-btn" title="Attach audio file">
                  <Upload size={14} />
                  <input type="file" accept="audio/*" hidden onChange={(e) => { attachOne(s, e.target.files[0]); e.target.value = ''; }} />
                </label>
                {s.audioName && (
                  <button className="icon-btn red" title="Remove audio" onClick={async () => { await deleteAudio(s.id).catch(() => {}); dispatch({ type: 'SONG_UPSERT', song: { id: s.id, audioName: '' } }); }}><X size={14} /></button>
                )}
              </td>
              <td>
                <button className={`tag ${s.used ? 'red' : 'green'} clickable`} onClick={() => dispatch({ type: 'SONG_SET_USED', id: s.id, used: !s.used })}>{s.used ? 'USED' : 'UNUSED'}</button>
              </td>
              <td className="right nowrap">
                <button className="icon-btn" onClick={() => setEdit({ ...s })}><Pencil size={16} /></button>
                <button className="icon-btn red" onClick={async () => { if (await confirm({ title: `Delete "${s.title}"?`, confirmText: 'Delete' })) { deleteAudio(s.id).catch(() => {}); dispatch({ type: 'SONG_DELETE', id: s.id }); } }}><Trash2 size={16} /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MoviesTab() {
  const { state, dispatch } = useStore();
  const { confirm, toast } = useDialogs();
  const [filter, setFilter] = useState('all');
  const [title, setTitle] = useState('');
  const [editing, setEditing] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const movies = state.movies;
  const counts = { all: movies.length, used: movies.filter((m) => m.used).length, unused: movies.filter((m) => !m.used).length };
  const shown = movies.filter((m) => filter === 'all' || (filter === 'used') === m.used);

  const add = (e) => {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    if (movies.some((m) => m.title.toLowerCase() === t.toLowerCase())) { toast('That movie is already in the list', 'error'); return; }
    dispatch({ type: 'MOVIE_UPSERT', movie: { id: `m_${Date.now().toString(36)}`, title: t } });
    setTitle('');
  };

  return (
    <div className="card">
      <div className="row gap wrap">
        <ListFilter value={filter} onChange={setFilter} counts={counts} />
        <form className="row gap grow" onSubmit={add}>
          <input className="input grow" placeholder="Add a movie…" value={title} onChange={(e) => setTitle(e.target.value)} />
          <button className="btn green"><Plus size={18} /> Add</button>
        </form>
        <button className="btn red" onClick={async () => {
          if (await confirm({ title: 'Reset movie chits?', message: 'All movies become available to draw again. Scores are not changed.', confirmText: 'Reset chits' })) dispatch({ type: 'MOVIES_RESET_USED' });
        }}><RotateCcw size={18} /> Reset Movie Chits</button>
      </div>
      <table className="table">
        <thead><tr><th>#</th><th>Movie</th><th>Status</th><th className="right">Actions</th></tr></thead>
        <tbody>
          {shown.map((m) => (
            <tr key={m.id}>
              <td className="muted">{m.no}</td>
              <td>
                {editing === m.id ? (
                  <input className="input" autoFocus value={editTitle} onChange={(e) => setEditTitle(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && editTitle.trim()) { dispatch({ type: 'MOVIE_UPSERT', movie: { id: m.id, title: editTitle.trim() } }); setEditing(null); } if (e.key === 'Escape') setEditing(null); }} />
                ) : m.title}
              </td>
              <td><button className={`tag ${m.used ? 'red' : 'green'} clickable`} onClick={() => dispatch({ type: 'MOVIE_SET_USED', id: m.id, used: !m.used })}>{m.used ? 'USED' : 'UNUSED'}</button></td>
              <td className="right nowrap">
                {editing === m.id ? (
                  <button className="icon-btn green" onClick={() => { if (editTitle.trim()) dispatch({ type: 'MOVIE_UPSERT', movie: { id: m.id, title: editTitle.trim() } }); setEditing(null); }}><Check size={16} /></button>
                ) : (
                  <button className="icon-btn" onClick={() => { setEditing(m.id); setEditTitle(m.title); }}><Pencil size={16} /></button>
                )}
                <button className="icon-btn red" onClick={async () => { if (await confirm({ title: `Delete "${m.title}"?`, confirmText: 'Delete' })) dispatch({ type: 'MOVIE_DELETE', id: m.id }); }}><Trash2 size={16} /></button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ResetsTab() {
  const { dispatch } = useStore();
  const { confirm, toast } = useDialogs();
  const items = [
    { label: 'Restart Team Selection', desc: 'Clears all teams. Leaders stay selected.', action: 'RESET_TEAMS', word: 'RESTART' },
    { label: 'Reset Song Guess game', desc: 'Song scores → 0, rounds cleared, all songs unused.', action: 'SONG_RESET_GAME' },
    { label: 'Reset Dumb Charades game', desc: 'Charades scores → 0, rounds cleared, all movie chits unused.', action: 'CH_RESET_GAME' },
    { label: 'Reset Movie Chits', desc: 'All movies can be drawn again. Scores unchanged.', action: 'MOVIES_RESET_USED' },
    { label: 'Reset Used Songs', desc: 'All songs can be played again. Scores unchanged.', action: 'SONGS_RESET_USED' },
    { label: 'Reset Scores', desc: 'Both games’ scores → 0 for all teams.', action: 'RESET_SCORES', word: 'RESET' },
    { label: 'Restore default song list', desc: 'Replaces your song list with the original 70 songs.', action: 'SONGS_RESTORE_DEFAULT' },
    { label: 'Restore default movie list', desc: 'Replaces your movie list with the original 50 movies.', action: 'MOVIES_RESTORE_DEFAULT' },
  ];
  const run = async (it) => {
    if (await confirm({ title: `${it.label}?`, message: it.desc, confirmText: it.label, requireText: it.word })) {
      dispatch({ type: it.action });
      toast(`${it.label} — done`);
    }
  };
  return (
    <div className="host-grid">
      {items.map((it) => (
        <div key={it.action} className="card reset-card">
          <div className="grow"><b>{it.label}</b><div className="small muted">{it.desc}</div></div>
          <button className="btn ghost" onClick={() => run(it)}><RotateCcw size={16} /> Reset</button>
        </div>
      ))}
      <div className="card reset-card danger-zone">
        <AlertTriangle className="red-text" />
        <div className="grow"><b>Reset the ENTIRE event</b><div className="small muted">Clears leaders, teams, scores, rounds and used songs/movies. Keeps employee names, team names, song and movie lists.</div></div>
        <button className="btn red" onClick={async () => {
          if (await confirm({ title: 'Reset the entire event?', message: 'All progress will be lost. This cannot be undone.', confirmText: 'Reset everything', requireText: 'RESET EVENT' })) {
            dispatch({ type: 'RESET_EVENT' });
            toast('Event reset');
          }
        }}><RotateCcw size={16} /> Reset Event</button>
      </div>
      <div className="card reset-card danger-zone">
        <AlertTriangle className="red-text" />
        <div className="grow"><b>Factory reset</b><div className="small muted">Erases everything (progress, custom lists and attached song audio) and restores the original employees, songs and movies.</div></div>
        <button className="btn red" onClick={async () => {
          if (await confirm({ title: 'Erase ALL data?', message: 'Employees, teams, scores and lists will be deleted.', confirmText: 'Erase everything', requireText: 'ERASE' })) {
            dispatch({ type: 'FACTORY_RESET' });
            clearAudio().catch(() => {});
            toast('All data erased');
          }
        }}><Trash2 size={16} /> Erase All</button>
      </div>
    </div>
  );
}

export default function HostPanel({ sub }) {
  const tab = TABS.some((t) => t.id === sub) ? sub : 'overview';
  return (
    <div className="page">
      <div className="page-head"><h2><Settings2 /> Host Control Panel</h2></div>
      <div className="tabs">
        {TABS.map(({ id, label, icon: Icon }) => (
          <a key={id} href={`#/host/${id}`} className={`tab ${tab === id ? 'on' : ''}`}><Icon size={18} /> {label}</a>
        ))}
      </div>
      {tab === 'overview' && <Overview />}
      {tab === 'teams' && <TeamsTab />}
      {tab === 'scores' && <ScoresTab />}
      {tab === 'songs' && <SongsTab />}
      {tab === 'movies' && <MoviesTab />}
      {tab === 'resets' && <ResetsTab />}
    </div>
  );
}


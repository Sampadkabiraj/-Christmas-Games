import { useState } from 'react';
import { Crown, ArrowUp, ArrowDown, X, Play, ArrowRight, Minus, Plus, Users, AlertTriangle } from 'lucide-react';
import { useStore, teamCountOf, sizesLabel, MIN_TEAMS, MAX_TEAMS } from '../store.jsx';
import { useDialogs } from '../components/Dialogs.jsx';
import { empMap } from '../selectors.js';
import { GROUP } from '../data/employees.js';

export default function Leaders() {
  const { state, dispatch } = useStore();
  const tc = teamCountOf(state);
  const { confirm, toast } = useDialogs();
  const [filter, setFilter] = useState('');
  const names = empMap(state);
  const count = state.employees.length;
  const n = state.leaders.length;

  if (state.teams.started) {
    return (
      <div className="page">
        <div className="card center">
          <h2>Team leaders are locked in</h2>
          <p className="muted">Team selection is already in progress.</p>
          <a className="btn gold big" href="#/teams">Go to Team Selection <ArrowRight /></a>
        </div>
      </div>
    );
  }

  // Up to one team per two players (leader + at least one teammate).
  const maxTeams = Math.max(MIN_TEAMS, Math.min(MAX_TEAMS, Math.floor(count / 2)));
  const setTeams = (t) => {
    const next = Math.max(MIN_TEAMS, Math.min(maxTeams, t));
    if (next < n) toast(`Only the first ${next} leaders are kept`, 'info');
    dispatch({ type: 'SET_TEAM_COUNT', count: next });
  };

  const toggle = (id) => {
    if (!state.leaders.includes(id) && n >= tc) {
      toast(`${tc} leaders already selected — untick one first`, 'error');
      return;
    }
    dispatch({ type: 'TOGGLE_LEADER', id });
  };

  const start = async () => {
    if (count < tc * 2) { toast(`Add more players first (at least ${tc * 2})`, 'error'); return; }
    dispatch({ type: 'START_TEAM_SELECTION' });
    window.location.hash = '#/teams';
  };

  // Can Akash, Priya and Ankita all fit in one team with this setup?
  const norm = (x) => x.trim().replace(/\s+/g, ' ').toLowerCase();
  const group = Object.values(GROUP).map((g) => state.employees.find((e) => norm(e.name) === norm(g))).filter(Boolean);
  const groupFree = group.filter((e) => !state.leaders.includes(e.id)).length;
  const places = Math.ceil(Math.max(0, count - tc) / tc); // teammates per team, leader not counted
  const groupTooBig = group.length >= 2 && groupFree > places;

  const shown = state.employees.filter((e) => !filter || e.name.toLowerCase().includes(filter.toLowerCase()));

  return (
    <div className="page">
      <div className="page-head">
        <h2>Step 1 · Choose the {tc} Team Leaders</h2>
        <div className={`count-badge big ${n === tc ? 'ok' : ''}`}><Crown size={22} /> {n}/{tc}</div>
      </div>

      <div className="card team-setup">
        <div className="ts-row">
          <div className="ts-block">
            <span className="ts-label">Number of teams</span>
            <div className="stepper">
              <button className="icon-btn" disabled={tc <= MIN_TEAMS} onClick={() => setTeams(tc - 1)} aria-label="Fewer teams"><Minus size={18} /></button>
              <span className="stepper-num">{tc}</span>
              <button className="icon-btn" disabled={tc >= maxTeams} onClick={() => setTeams(tc + 1)} aria-label="More teams"><Plus size={18} /></button>
            </div>
          </div>
          <div className="ts-block grow">
            <span className="ts-label">Or pick players per team</span>
            <div className="row gap wrap">
              {[2, 3, 4, 5, 6].map((size) => {
                const t = Math.round(count / size);
                const ok = t >= MIN_TEAMS && t <= MAX_TEAMS;
                return (
                  <button key={size} className={`btn small ${ok && t === tc ? 'gold' : 'ghost'}`} disabled={!ok} onClick={() => setTeams(t)}>
                    {size} per team
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="ts-result">
          <Users size={20} className="gold-text" />
          {count >= tc * 2
            ? <span><b>{count}</b> players → <b>{sizesLabel(count, tc)}</b> (leader included). Earlier teams get the extra member.</span>
            : <span className="red-text">{count} players is too few for {tc} teams. Each team needs at least 2 people. <a href="#/employees">Add players</a></span>}
        </div>
        {groupTooBig && (
          <div className="alert warn">
            <AlertTriangle size={20} />
            <span>
              {group.map((e) => e.name).join(', ')} can't all fit in one team: each team has only {places} place{places === 1 ? '' : 's'} besides the leader.
              {' '}Make one of them a leader, or choose bigger teams.
            </span>
          </div>
        )}
      </div>

      <div className="two-col">
        <div className="card">
          <div className="row gap">
            <h3 className="grow">All Employees</h3>
            <input className="input" placeholder="Search…" value={filter} onChange={(e) => setFilter(e.target.value)} />
          </div>
          {count === 0 ? (
            <p className="empty">No employees yet. <a href="#/employees">Add employees first.</a></p>
          ) : (
            <div className="check-grid">
              {shown.map((e) => {
                const checked = state.leaders.includes(e.id);
                const disabled = !checked && n >= tc;
                return (
                  <label key={e.id} className={`check-item ${checked ? 'checked' : ''} ${disabled ? 'disabled' : ''}`}>
                    <input type="checkbox" checked={checked} disabled={disabled} onChange={() => toggle(e.id)} />
                    <span>{e.name}</span>
                    {checked && <Crown size={16} className="gold-text" />}
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <h3>Selected Leaders <span className="muted">({n}/{tc})</span></h3>
          <p className="muted small">Order decides team numbers (first = Team 1).</p>
          <ol className="leader-list">
            {Array.from({ length: tc }, (_, i) => {
              const id = state.leaders[i];
              return (
                <li key={i} className={id ? 'filled' : ''}>
                  <span className="leader-team">{state.teamNames[i]}</span>
                  <span className="grow leader-name">{id ? names.get(id) : <i className="muted">Not chosen</i>}</span>
                  {id && (
                    <span className="nowrap">
                      <button className="icon-btn" disabled={i === 0} onClick={() => dispatch({ type: 'MOVE_LEADER', index: i, dir: -1 })}><ArrowUp size={16} /></button>
                      <button className="icon-btn" disabled={i === n - 1} onClick={() => dispatch({ type: 'MOVE_LEADER', index: i, dir: 1 })}><ArrowDown size={16} /></button>
                      <button className="icon-btn red" onClick={() => dispatch({ type: 'TOGGLE_LEADER', id })}><X size={16} /></button>
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
          <button className="btn gold big full" disabled={n !== tc} onClick={start}>
            <Play size={22} /> Start Team Selection
          </button>
          {n !== tc && <p className="muted small center">Select {tc - n} more leader{tc - n === 1 ? '' : 's'} to continue.</p>}
        </div>
      </div>
    </div>
  );
}

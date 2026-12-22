import { useState } from 'react';
import { Crown, ArrowUp, ArrowDown, X, Play, AlertTriangle, ArrowRight } from 'lucide-react';
import { useStore, TEAM_COUNT, sizesLabel } from '../store.jsx';
import { useDialogs } from '../components/Dialogs.jsx';
import { empMap } from '../selectors.js';

export default function Leaders() {
  const { state, dispatch } = useStore();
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

  const toggle = (id) => {
    if (!state.leaders.includes(id) && n >= TEAM_COUNT) {
      toast(`${TEAM_COUNT} leaders already selected — untick one first`, 'error');
      return;
    }
    dispatch({ type: 'TOGGLE_LEADER', id });
  };

  const start = async () => {
    if (count < TEAM_COUNT * 2) { toast(`Add more players first (at least ${TEAM_COUNT * 2})`, 'error'); return; }
    dispatch({ type: 'START_TEAM_SELECTION' });
    window.location.hash = '#/teams';
  };

  const shown = state.employees.filter((e) => !filter || e.name.toLowerCase().includes(filter.toLowerCase()));

  return (
    <div className="page">
      <div className="page-head">
        <h2>Step 1 · Choose the {TEAM_COUNT} Team Leaders</h2>
        <div className={`count-badge big ${n === TEAM_COUNT ? 'ok' : ''}`}><Crown size={22} /> {n}/{TEAM_COUNT}</div>
      </div>

      {count >= TEAM_COUNT && (
        <div className="alert info">
          <AlertTriangle size={22} />
          <span><b>{count}</b> players → <b>{sizesLabel(count)}</b> (leader included). Earlier teams get the extra member. <a href="#/employees">View players</a></span>
        </div>
      )}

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
                const disabled = !checked && n >= TEAM_COUNT;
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
          <h3>Selected Leaders <span className="muted">({n}/{TEAM_COUNT})</span></h3>
          <p className="muted small">Order decides team numbers (first = Team 1).</p>
          <ol className="leader-list">
            {Array.from({ length: TEAM_COUNT }, (_, i) => {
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
          <button className="btn gold big full" disabled={n !== TEAM_COUNT} onClick={start}>
            <Play size={22} /> Start Team Selection
          </button>
          {n !== TEAM_COUNT && <p className="muted small center">Select {TEAM_COUNT - n} more leader{TEAM_COUNT - n === 1 ? '' : 's'} to continue.</p>}
        </div>
      </div>
    </div>
  );
}

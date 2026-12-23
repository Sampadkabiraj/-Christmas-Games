import { useRef, useState } from 'react';
import { ArrowRight, Crown, Mic, Plus, Upload, ClipboardPaste, X, Lock, Trash2 } from 'lucide-react';
import { useStore, sizesLabel, teamCountOf } from '../store.jsx';
import { useDialogs } from '../components/Dialogs.jsx';
import { HOSTS } from '../data/employees.js';

const keyOf = (n) => n.trim().replace(/\s+/g, ' ').toLowerCase();

/** Turn pasted text or an uploaded .txt/.csv into clean names (drops "1." numbering, totals, blanks). */
function parseNames(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.split(/[,;\t]/)[0]) // CSV: first column
    .map((n) => n.replace(/^\s*["']?|["']?\s*$/g, ''))
    .map((n) => n.replace(/^\s*(\d+\s*[.)\-:]\s*|[-•*]\s+)/, '').trim())
    // Skip blank lines, a header row (exactly "Name", "Players", …) and "Total: 27"-style lines.
    .filter((n) => n && !/^((player|employee)\s*)?names?$|^(players|employees)$|^total\b/i.test(n));
}

export default function Employees() {
  const { state, dispatch } = useStore();
  const tc = teamCountOf(state);
  const { confirm, toast } = useDialogs();
  const [name, setName] = useState('');
  const [bulk, setBulk] = useState('');
  const fileRef = useRef(null);
  const leaders = new Set(state.leaders);
  const count = state.employees.length;
  const locked = state.teams.started;

  const addNames = (names) => {
    const seen = new Set(state.employees.map((e) => keyOf(e.name)));
    const fresh = [];
    const dupes = [];
    names.forEach((n) => {
      if (seen.has(keyOf(n))) dupes.push(n);
      else { seen.add(keyOf(n)); fresh.push(n); }
    });
    if (fresh.length) dispatch({ type: 'ADD_EMPLOYEES', names: fresh });
    const msg = `Added ${fresh.length} player${fresh.length === 1 ? '' : 's'}`
      + (dupes.length ? ` · skipped ${dupes.length} already in the list (${dupes.slice(0, 3).join(', ')}${dupes.length > 3 ? '…' : ''})` : '');
    toast(msg, fresh.length ? (dupes.length ? 'info' : 'success') : 'error', 5000);
    return fresh.length;
  };

  const addOne = (e) => {
    e.preventDefault();
    const n = name.trim().replace(/\s+/g, ' ');
    if (!n) return;
    if (addNames([n])) setName('');
  };

  const addBulk = () => {
    const names = parseNames(bulk);
    if (!names.length) { toast('No names found — put one name per line', 'error'); return; }
    if (addNames(names)) setBulk('');
  };

  const onFile = async (file) => {
    if (!file) return;
    const text = await file.text();
    const names = parseNames(text);
    if (!names.length) { toast('No names found in that file', 'error'); return; }
    addNames(names);
  };

  const remove = async (emp) => {
    if (await confirm({ title: `Remove ${emp.name}?`, message: 'They will be taken out of the player list.', confirmText: 'Remove' })) {
      dispatch({ type: 'DELETE_EMPLOYEE', id: emp.id });
    }
  };

  const clearAll = async () => {
    if (await confirm({ title: 'Remove ALL players?', message: 'The player list and leader choices will be emptied.', confirmText: 'Remove all', requireText: 'DELETE' })) {
      dispatch({ type: 'CLEAR_EMPLOYEES' });
    }
  };

  return (
    <div className="page">
      <div className="page-head">
        <h2>Players</h2>
        <div className={`count-badge ${count >= tc * 2 ? 'ok' : 'warn'}`}>
          {count} players{count >= tc ? ` · ${sizesLabel(count, tc)}` : ''}
        </div>
      </div>

      <div className="card hosts-card">
        <Mic size={22} className="gold-text" />
        <span className="muted small">HOSTED BY</span>
        <input
          className="input host-input"
          placeholder="Host name"
          value={state.settings.host ?? HOSTS.join(' & ')}
          onChange={(e) => dispatch({ type: 'SET_SETTING', key: 'host', value: e.target.value })}
          onBlur={(e) => dispatch({ type: 'SET_SETTING', key: 'host', value: e.target.value.trim().replace(/\s+/g, ' ') })}
          aria-label="Host name"
        />
      </div>

      {/* Add players */}
      <div className="card add-players">
        <h3>Add Players</h3>
        {locked ? (
          <div className="alert info">
            <Lock size={20} />
            <span>Team selection has started, so players can't be added or removed now. Restart team selection (Host Panel → Resets) to change the list.</span>
          </div>
        ) : (
          <div className="add-grid">
            <form className="add-box" onSubmit={addOne}>
              <div className="add-title"><Plus size={18} /> Add one player</div>
              <div className="row gap">
                <input className="input grow" placeholder="Player name" value={name} onChange={(e) => setName(e.target.value)} />
                <button className="btn green" disabled={!name.trim()}><Plus size={18} /> Add</button>
              </div>
            </form>

            <div className="add-box">
              <div className="add-title"><ClipboardPaste size={18} /> Bulk upload</div>
              <textarea
                className="input"
                rows={5}
                value={bulk}
                onChange={(e) => setBulk(e.target.value)}
              />
              <div className="row gap wrap">
                <button className="btn green" disabled={!bulk.trim()} onClick={addBulk}><Plus size={18} /> Add all</button>
                <span className="muted small">or</span>
                <button className="btn ghost" onClick={() => fileRef.current?.click()}><Upload size={18} /> Upload .txt / .csv</button>
                <input ref={fileRef} type="file" accept=".txt,.csv,text/plain,text/csv" hidden onChange={(e) => { onFile(e.target.files[0]); e.target.value = ''; }} />
              </div>
              <p className="muted small">One name per line. Numbering like “1.” is removed automatically and names already in the list are skipped.</p>
            </div>
          </div>
        )}
      </div>

      {/* Roster */}
      <div className="card">
        <div className="row gap">
          <h3 className="grow">All Players</h3>
          {!locked && count > 0 && <button className="btn ghost-red btn small" onClick={clearAll}><Trash2 size={16} /> Clear all players</button>}
        </div>
        {count === 0 ? (
          <p className="empty">No players yet. Add them above, one by one or with bulk upload.</p>
        ) : (
          <div className="roster">
            {state.employees.map((e) => (
              <div key={e.id} className={`roster-item ${leaders.has(e.id) ? 'leader' : ''}`}>
                <span>{e.name}</span>
                <span className="row gap">
                  {leaders.has(e.id) && <Crown size={16} className="gold-text" />}
                  {!locked && <button className="icon-btn red" title={`Remove ${e.name}`} onClick={() => remove(e)}><X size={14} /></button>}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="row end">
        <a className="btn gold big" href="#/leaders">Next: Choose Team Leaders <ArrowRight size={20} /></a>
      </div>
    </div>
  );
}

import { ArrowRight, Crown, Mic } from 'lucide-react';
import { useStore, sizesLabel } from '../store.jsx';
import { HOSTS } from '../data/employees.js';

/** Read-only roster: every player is pre-entered, nothing to type on the night. */
export default function Employees() {
  const { state } = useStore();
  const leaders = new Set(state.leaders);
  const count = state.employees.length;

  return (
    <div className="page">
      <div className="page-head">
        <h2>Players</h2>
        <div className="count-badge ok">{count} players · {sizesLabel(count)}</div>
      </div>

      <div className="card hosts-card">
        <Mic size={22} className="gold-text" />
        <span className="muted small">HOSTED BY</span>
        <span className="host-names">{HOSTS.join(' & ')}</span>
      </div>

      <div className="card">
        <div className="roster">
          {state.employees.map((e) => (
            <div key={e.id} className={`roster-item ${leaders.has(e.id) ? 'leader' : ''}`}>
              <span>{e.name}</span>
              {leaders.has(e.id) && <Crown size={16} className="gold-text" />}
            </div>
          ))}
        </div>
      </div>

      <div className="row end">
        <a className="btn gold big" href="#/leaders">Next: Choose Team Leaders <ArrowRight size={20} /></a>
      </div>
    </div>
  );
}

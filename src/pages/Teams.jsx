import { useEffect, useRef, useState } from 'react';
import { Shuffle, Sparkles, Crown, CheckCircle2, Download, Printer, RotateCcw, Gift, UserCheck, PartyPopper, ArrowRight } from 'lucide-react';
import { useStore, availablePool, sizesLabel, teamCountOf } from '../store.jsx';
import { useDialogs } from '../components/Dialogs.jsx';
import { empMap, teamInfo, teamsDone } from '../selectors.js';
import { shuffle, pickRandom } from '../lib/random.js';
import { makePlan, pickMembers } from '../lib/teamPick.js';
import { GROUP } from '../data/employees.js';
import { downloadCsv } from '../lib/csv.js';
import { celebrate } from '../lib/confetti.js';
import { sfx } from '../lib/sfx.js';

const SHUFFLE_MS = 2200;
const SPIN_MS = 1400;
const STAGGER_MS = 1300;

/** A single name slot that spins through random names, then lands on the real one. */
function RevealSlot({ finalName, delay, spinNames, onLanded }) {
  const [shown, setShown] = useState('?');
  const [landed, setLanded] = useState(false);
  useEffect(() => {
    let iv;
    const t1 = setTimeout(() => {
      iv = setInterval(() => setShown(pickRandom(spinNames) || '?'), 70);
    }, delay);
    const t2 = setTimeout(() => {
      clearInterval(iv);
      setShown(finalName);
      setLanded(true);
      sfx.reveal();
      onLanded?.();
    }, delay + SPIN_MS);
    return () => { clearTimeout(t1); clearTimeout(t2); clearInterval(iv); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <div className={`member-slot ${landed ? 'landed' : 'spinning'}`}>{shown}</div>;
}

function TeamCard({ team, t, slots, active, remaining, anim, onSelect, onShuffle, onReveal, onAnimDone }) {
  const completed = t.status === 'completed';
  const shuffled = t.status === 'shuffled';
  const isShuffling = anim?.type === 'shuffle' && anim.idx === team.idx;
  const isRevealing = anim?.type === 'reveal' && anim.idx === team.idx;
  const [landedCount, setLandedCount] = useState(0);

  useEffect(() => { if (!isRevealing) setLandedCount(0); }, [isRevealing]);
  useEffect(() => {
    if (isRevealing && landedCount === anim.members.length) {
      celebrate(2500);
      const id = setTimeout(onAnimDone, 600);
      return () => clearTimeout(id);
    }
    return undefined;
  }, [landedCount, isRevealing]);

  const revealDone = completed && !isRevealing;
  return (
    <div className={`team-card ${active ? 'active' : ''} ${completed ? 'completed' : ''}`}>
      <div className="team-card-head">
        <span className="team-number">{team.name}</span>
        {completed ? <span className="tag green"><CheckCircle2 size={14} /> COMPLETED</span>
          : active ? <span className="tag gold">ON STAGE</span>
          : shuffled ? <span className="tag">Shuffled</span> : null}
      </div>
      <div className="team-leader"><Crown size={18} className="gold-text" /> {team.leader}</div>

      <div className="reveal-area">
        {isShuffling ? (
          <div className="shuffle-boxes">
            {[0, 1, 2, 3, 4].map((i) => <Gift key={i} size={34} style={{ animationDelay: `${i * 0.12}s` }} />)}
          </div>
        ) : isRevealing ? (
          anim.members.map((m, i) => (
            <RevealSlot key={i} finalName={m} delay={i * STAGGER_MS} spinNames={anim.spinNames} onLanded={() => setLandedCount((c) => c + 1)} />
          ))
        ) : revealDone ? (
          team.members.map((m, i) => <div key={i} className="member-slot landed">{m}</div>)
        ) : (
          Array.from({ length: Math.max(1, slots) }, (_, i) => <div key={i} className="member-slot hidden-slot">?</div>)
        )}
      </div>

      {shuffled && !isShuffling && <div className="msg green">Team Members Shuffled Successfully!</div>}
      {isRevealing && landedCount === anim.members.length && <div className="msg gold">Congratulations! Your Team Is Ready!</div>}
      {revealDone && active && <div className="msg gold">Congratulations! Your Team Is Ready!</div>}

      {!completed && (
        <div className="team-actions">
          {!active && <button className="btn ghost" onClick={onSelect} disabled={!!anim}><UserCheck size={18} /> Call Leader</button>}
          <button className="btn red" onClick={onShuffle} disabled={!active || !!anim || remaining === 0}><Shuffle size={18} /> Shuffle Team Members</button>
          <button className="btn gold" onClick={onReveal} disabled={!active || !shuffled || !!anim}><Sparkles size={18} /> Reveal Team</button>
        </div>
      )}
    </div>
  );
}

function FinalTeams({ info, total }) {
  const { dispatch } = useStore();
  const tc = info.length;
  const { confirm } = useDialogs();
  const csv = () => {
    const rows = [['Team', 'Role', 'Name']];
    info.forEach((t) => {
      rows.push([t.name, 'Leader', t.leader]);
      t.members.forEach((m) => rows.push([t.name, 'Member', m]));
    });
    downloadCsv('christmas-party-2026-teams.csv', rows);
  };
  const restart = async () => {
    if (await confirm({
      title: 'Restart team selection?',
      message: `All ${tc} teams will be cleared (leaders stay selected). Game scores are kept per team number.`,
      confirmText: 'Restart',
      requireText: 'RESTART',
    })) dispatch({ type: 'RESET_TEAMS' });
  };
  return (
    <section className="final-teams print-area">
      <div className="final-banner">
        <PartyPopper size={40} />
        <div>
          <h2>All {tc} Teams Are Ready!</h2>
          <p>{total} players · {sizesLabel(total, tc)}</p>
        </div>
        <PartyPopper size={40} className="flip" />
      </div>
      <div className="final-grid">
        {info.map((t) => (
          <div key={t.idx} className="final-team">
            <h3>{t.name}</h3>
            <div className="final-leader"><Crown size={16} /> {t.leader}</div>
            <ul>{t.members.map((m) => <li key={m}>{m}</li>)}</ul>
          </div>
        ))}
      </div>
      <div className="row gap center-row no-print">
        <button className="btn green" onClick={csv}><Download size={18} /> Download Teams as CSV</button>
        <button className="btn ghost" onClick={() => window.print()}><Printer size={18} /> Print Teams</button>
        <button className="btn ghost" onClick={() => celebrate()}><Sparkles size={18} /> Celebrate</button>
        <button className="btn red" onClick={restart}><RotateCcw size={18} /> Restart Team Selection</button>
        <a className="btn gold" href="#/songs">Start Game 2 <ArrowRight size={18} /></a>
      </div>
    </section>
  );
}

export default function Teams() {
  const { state, dispatch } = useStore();
  const tc = teamCountOf(state);
  const { toast } = useDialogs();
  const [anim, setAnim] = useState(null);
  const shuffleTimer = useRef(null);
  const wasDone = useRef(teamsDone(state));

  useEffect(() => () => clearTimeout(shuffleTimer.current), []);

  const done = teamsDone(state);
  useEffect(() => {
    if (done && !wasDone.current && !anim) {
      setTimeout(() => { celebrate(5000); sfx.correct(); }, 300);
    }
    if (!anim) wasDone.current = done;
  }, [done, anim]);

  if (!state.teams.started) {
    return (
      <div className="page">
        <div className="card center">
          <h2>Random Team Selection</h2>
          <p className="muted">First choose the {tc} team leaders.</p>
          <a className="btn gold big" href="#/leaders">Choose Team Leaders <ArrowRight /></a>
        </div>
      </div>
    );
  }

  const names = empMap(state);
  const info = teamInfo(state);
  const pool = availablePool(state);
  const active = state.teams.activeTeam;
  const completedCount = state.teams.list.filter((t) => t.status === 'completed').length;

  const doShuffle = (idx) => {
    const p = availablePool(state);
    if (!p.length) return;
    dispatch({ type: 'SHUFFLE_TEAM', idx, pool: shuffle(p) });
    setAnim({ type: 'shuffle', idx });
    sfx.shuffle();
    clearTimeout(shuffleTimer.current);
    shuffleTimer.current = setTimeout(() => {
      setAnim(null);
      toast('Team Members Shuffled Successfully!');
    }, SHUFFLE_MS);
  };

  const doReveal = (idx) => {
    const sh = state.teams.shuffle;
    if (!sh || sh.teamIdx !== idx) return;
    const remainingTeams = state.teams.list.filter((t) => t.status !== 'completed').length;
    const k = Math.min(sh.pool.length, Math.ceil(sh.pool.length / Math.max(1, remainingTeams)));
    // Randomly select k employees from the shuffled pool (keeping the special group together).
    const norm = (n) => n.trim().replace(/\s+/g, ' ').toLowerCase();
    const idOf = (n) => state.employees.find((e) => norm(e.name) === norm(n))?.id;
    const plan = makePlan(state.leaders, Object.values(GROUP).map(idOf));
    const openTeams = state.teams.list.map((t, i) => (t.status !== 'completed' ? i : -1)).filter((i) => i >= 0);
    const picked = pickMembers({ pool: sh.pool, k, idx, openTeams, plan });
    dispatch({ type: 'REVEAL_TEAM', idx, members: picked });
    sfx.drumroll();
    setAnim({
      type: 'reveal',
      idx,
      members: picked.map((id) => names.get(id)),
      spinNames: sh.pool.map((id) => names.get(id)),
    });
  };

  return (
    <div className="page">
      <div className="page-head">
        <h2>Random Team Selection</h2>
        <div className="row gap">
          <div className="count-badge big">Remaining employees: <b>{pool.length}</b></div>
          <div className="count-badge big ok">{completedCount}/{tc} teams ready</div>
        </div>
      </div>

      {!done && (
        <div className="steps">
          <div className={`step ${active != null ? 'done' : ''}`}><b>A</b> Host calls a leader forward</div>
          <div className="step"><b>B</b> Leader clicks <i>Shuffle Team Members</i></div>
          <div className="step"><b>C</b> Leader clicks <i>Reveal Team</i></div>
          <div className="step"><b>D</b> Revealed members leave the pool</div>
        </div>
      )}

      {done && <FinalTeams info={info} total={state.leaders.length + state.teams.list.reduce((a, t) => a + t.members.length, 0)} />}

      <div className="team-grid no-print">
        {info.map((team) => (
          <TeamCard
            key={team.idx}
            team={team}
            t={state.teams.list[team.idx]}
            slots={Math.ceil(pool.length / Math.max(1, tc - completedCount))}
            active={active === team.idx}
            remaining={pool.length}
            anim={anim}
            onSelect={() => dispatch({ type: 'SELECT_TEAM', idx: team.idx })}
            onShuffle={() => doShuffle(team.idx)}
            onReveal={() => doReveal(team.idx)}
            onAnimDone={() => setAnim(null)}
          />
        ))}
      </div>
    </div>
  );
}

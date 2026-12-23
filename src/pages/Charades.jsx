import { useEffect, useRef, useState } from 'react';
import {
  Clapperboard, Ticket, Eye, EyeOff, Check, X, SkipForward, ArrowRight, Pause, Play, RotateCcw,
  Crown, AlertTriangle, Trophy, UserCheck, Sparkles, List as ListIcon,
} from 'lucide-react';
import { useStore, teamCountOf, POINTS_BONUS, POINTS_CORRECT } from '../store.jsx';
import { useDialogs } from '../components/Dialogs.jsx';
import TimerRing from '../components/TimerRing.jsx';
import RoundPanel from '../components/RoundPanel.jsx';
import ListModal from '../components/ListModal.jsx';
import { useNow } from '../components/useNow.js';
import { charadesDone, roundsPerTeam, teamInfo } from '../selectors.js';
import { pickRandom } from '../lib/random.js';
import { CHARADES_BONUS_WITHIN_MS, CHARADES_MS, isPaused, isRunning, timeLeft } from '../lib/timer.js';
import { burst } from '../lib/confetti.js';
import { sfx } from '../lib/sfx.js';

const DRAW_ANIM_MS = 1600;

export default function Charades() {
  const { state, dispatch } = useStore();
  const tc = teamCountOf(state);
  const { confirm, toast } = useDialogs();
  const c = state.charades;
  const info = teamInfo(state);
  const counts = roundsPerTeam(c.rounds, tc);
  const movie = state.movies.find((m) => m.id === c.movieId);
  const unused = state.movies.filter((m) => !m.used);
  const running = isRunning(c.timer);
  const now = useNow(running, 250);
  const elapsed = c.timer ? CHARADES_MS - timeLeft(c.timer, now) : 0;
  const autoBonus = elapsed <= CHARADES_BONUS_WITHIN_MS;
  const [bonusMode, setBonusMode] = useState('auto'); // 'auto' | 'on' | 'off'
  const bonus = bonusMode === 'auto' ? autoBonus : bonusMode === 'on';
  const [drawing, setDrawing] = useState(false);
  const [showList, setShowList] = useState(false);
  const drawTimer = useRef(null);
  const inRound = !['idle', 'judged'].includes(c.phase);

  useEffect(() => { setBonusMode('auto'); }, [c.movieId]);

  // Chime once when the 30-second bonus window closes (only when the clock actually crosses it).
  const prevElapsed = useRef(elapsed);
  const [bonusFlash, setBonusFlash] = useState(false);
  useEffect(() => {
    const crossed = prevElapsed.current < CHARADES_BONUS_WITHIN_MS && elapsed >= CHARADES_BONUS_WITHIN_MS;
    prevElapsed.current = elapsed;
    if (crossed && running && c.phase === 'performing') {
      sfx.bonusEnd();
      setBonusFlash(true);
    }
  }, [elapsed, running, c.phase]);
  useEffect(() => {
    if (!bonusFlash) return undefined;
    const id = setTimeout(() => setBonusFlash(false), 4000);
    return () => clearTimeout(id);
  }, [bonusFlash]);
  useEffect(() => { prevElapsed.current = 0; setBonusFlash(false); }, [c.movieId]);
  useEffect(() => () => clearTimeout(drawTimer.current), []);

  const draw = () => {
    const m = pickRandom(unused);
    if (!m) { toast('All movie chits are used — reset the movie chits in the Host Panel', 'error', 5000); return; }
    setDrawing(true);
    sfx.shuffle();
    clearTimeout(drawTimer.current);
    drawTimer.current = setTimeout(() => {
      setDrawing(false);
      dispatch({ type: 'CH_DRAW', movieId: m.id });
    }, DRAW_ANIM_MS);
  };

  // Swap an unrevealed chit for another random one (the old one goes back into the pool).
  const changeMovie = () => {
    const m = pickRandom(unused);
    if (!m) { toast('No other movie chits left', 'error'); return; }
    dispatch({ type: 'CH_CHANGE', movieId: m.id });
    sfx.shuffle();
    toast('New movie chit drawn', 'info');
  };

  const reveal = () => { dispatch({ type: 'CH_REVEAL' }); sfx.start(); };

  const judge = (correct) => {
    dispatch({ type: 'CH_JUDGE', correct, bonus: correct && bonus, elapsedMs: elapsed });
    if (correct) { sfx.correct(); burst(); } else sfx.wrong();
  };

  const skip = async () => {
    if (!(await confirm({ title: 'Skip this movie chit?', message: 'No points will be awarded. This movie will not be drawn again. The team can draw a new chit.', confirmText: 'Skip chit' }))) return;
    dispatch({ type: 'CH_SKIP' });
  };

  const selectTeam = async (idx) => {
    if (drawing) return;
    if (inRound && !(await confirm({ title: 'Abandon this round?', message: 'The current chit has not been scored. It stays used.', confirmText: 'Move on' }))) return;
    if (inRound) dispatch({ type: 'CH_SKIP' });
    if (idx === undefined) dispatch({ type: 'CH_NEXT_TEAM' });
    else dispatch({ type: 'CH_SET_TEAM', idx });
  };

  const team = info[c.team];
  const showMovie = movie && ['performing', 'timeup', 'judged'].includes(c.phase);

  return (
    <div className="page">
      <div className="page-head">
        <h2><Clapperboard /> Bollywood Dumb Charades</h2>
        <div className="row gap">
          <span className="count-badge">{unused.length} chits left / {state.movies.length}</span>
        </div>
      </div>

      {charadesDone(state) && (
        <div className="alert ok">
          <Trophy size={22} /> <span>All {state.settings.charadesRoundsPerTeam} rounds are done. Game 3 is complete!</span>
          <div className="grow" />
          <a className="btn gold" href="#/winner">Announce the Winner <ArrowRight size={18} /></a>
        </div>
      )}

      <div className="game-layout">
        <section className="stage card charades-stage">
          <div className="stage-top">
            <div>
              <div className="muted small">ON STAGE</div>
              <div className="stage-team">{team.name}</div>
              {team.leader && <div className="muted"><Crown size={16} className="gold-text" /> {team.leader}{team.members.length ? ` · ${team.members.join(', ')}` : ''}</div>}
            </div>
            <div className="stage-score">
              <div className="muted small">CHARADES SCORE</div>
              <div className="score-big">{state.scores.charades[c.team]}</div>
            </div>
          </div>

          {c.interrupted && (
            <div className="alert warn">
              <AlertTriangle size={20} /> <span>This round was interrupted (page refreshed). Press <b>Resume</b> to continue the timer or <b>Reset Round</b> to restart it.</span>
            </div>
          )}

          <div className="charades-main">
            <div className="chit-area">
              {drawing ? (
                <div className="chits-shuffle">
                  {[0, 1, 2, 3, 4].map((i) => <div key={i} className="chit mini" style={{ animationDelay: `${i * 0.1}s` }}><Ticket /></div>)}
                </div>
              ) : c.phase === 'idle' ? (
                <div className="chit placeholder">
                  <Ticket size={48} />
                  <span>Leader, come forward and draw a movie chit!</span>
                </div>
              ) : c.phase === 'drawn' ? (
                <div className="chit sealed">
                  <Ticket size={56} />
                  <span>SECRET MOVIE CHIT</span>
                  <small>Only the performer should look when it is revealed</small>
                </div>
              ) : showMovie && (c.hidden ? (
                <div className="chit sealed">
                  <EyeOff size={48} />
                  <span>Movie hidden from audience</span>
                </div>
              ) : (
                <div className="chit open">
                  <small>ACT OUT THIS MOVIE</small>
                  <div className="movie-title">{movie.title}</div>
                </div>
              ))}
            </div>
            <div className="charades-timer">
              <TimerRing timer={['performing', 'timeup', 'judged'].includes(c.phase) ? c.timer : null} label="seconds" size={250} idleText="120" showPaused={c.phase !== 'judged'} />
              {c.phase === 'performing' && (
                <div className={`bonus-hint ${autoBonus ? 'on' : ''} ${bonusFlash ? 'flash' : ''}`}>
                  {bonusFlash ? '30 seconds done · bonus window closed' : autoBonus ? `Bonus window open · +${POINTS_BONUS} within 30s` : 'Bonus window closed'}
                </div>
              )}
            </div>
          </div>

          {c.phase === 'timeup' && <div className="times-up">TIME'S UP!</div>}
          {c.phase === 'judged' && c.result && (
            <div className={`result ${c.result.correct ? 'good' : 'bad'}`}>
              {c.result.correct ? `CORRECT! +${c.result.points} points` : 'INCORRECT — 0 points'}
            </div>
          )}

          {/* Controls: only what the host needs at each step */}
          {c.phase === 'idle' && (
            <div className="controls">
              <button className="btn gold xl-btn" disabled={drawing} onClick={draw}><Ticket size={26} /> Start Round · Draw Chit</button>
            </div>
          )}
          {c.phase === 'drawn' && (
            <div className="controls">
              <button className="btn gold xl-btn" onClick={reveal}><Sparkles size={26} /> Reveal Movie</button>
              <button className="btn ghost" onClick={changeMovie}><Ticket size={18} /> Change Movie</button>
            </div>
          )}
          {['performing', 'timeup'].includes(c.phase) && (
            <>
              <div className="controls">
                <button className="btn ghost" onClick={() => dispatch({ type: 'CH_TOGGLE_HIDE' })}>
                  {c.hidden ? <><Eye size={18} /> Show Movie</> : <><EyeOff size={18} /> Hide Movie</>}
                </button>
              </div>
              <div className="controls">
                <label className={`bonus-toggle ${bonus ? 'on' : ''}`} title="Auto-ticked while inside the first 30 seconds">
                  <input type="checkbox" checked={bonus} onChange={(e) => setBonusMode(e.target.checked ? 'on' : 'off')} />
                  Guessed within 30s (+{POINTS_BONUS}){bonusMode === 'auto' ? ' · auto' : ''}
                </label>
                <button className="btn green big-btn" onClick={() => judge(true)}><Check size={22} /> Correct Answer (+{POINTS_CORRECT}{bonus ? `+${POINTS_BONUS}` : ''})</button>
                <button className="btn red big-btn" onClick={() => judge(false)}><X size={22} /> Incorrect Answer</button>
              </div>
            </>
          )}
          {c.phase === 'judged' && (
            <div className="controls">
              <button className="btn gold xl-btn" onClick={() => selectTeam()}><ArrowRight size={26} /> Next Team</button>
            </div>
          )}

          <div className="controls minor">
            {running && <button className="btn ghost small" onClick={() => dispatch({ type: 'CH_PAUSE' })}><Pause size={16} /> Pause</button>}
            {isPaused(c.timer) && inRound && <button className="btn green small" onClick={() => dispatch({ type: 'CH_RESUME' })}><Play size={16} /> Resume</button>}
            {['performing', 'timeup'].includes(c.phase) && <button className="btn ghost small" onClick={() => dispatch({ type: 'CH_RESET_ROUND' })}><RotateCcw size={16} /> Reset Round</button>}
            {inRound && <button className="btn ghost small" onClick={skip}><SkipForward size={16} /> Skip Chit</button>}
            {c.phase !== 'judged' && <button className="btn ghost small" disabled={drawing} onClick={() => selectTeam()}><ArrowRight size={16} /> Next Team</button>}
            <button className="btn ghost small" onClick={() => setShowList(true)}><ListIcon size={16} /> View Movie List</button>
          </div>
        </section>

        <RoundPanel
          rounds={c.rounds}
          totalRounds={state.settings.charadesRoundsPerTeam}
          currentTeam={c.team}
          scores={state.scores.charades}
          onPick={(idx) => (idx !== c.team ? selectTeam(idx) : null)}
        />
      </div>

      <h3 className="section-title">All Teams</h3>
      <div className="ch-team-grid">
        {info.map((t) => (
          <div key={t.idx} className={`ch-team ${t.idx === c.team ? 'active' : ''}`}>
            <div className="row gap">
              <b className="grow">{t.name}</b>
              <span className="tag gold">{state.scores.charades[t.idx]} pts</span>
            </div>
            {t.leader && <div className="small"><Crown size={14} className="gold-text" /> {t.leader}</div>}
            {t.members.length > 0 && <div className="small muted">{t.members.join(', ')}</div>}
            <div className="row gap ch-team-foot">
              <span className={`small ${counts[t.idx] >= state.settings.charadesRoundsPerTeam ? 'green-text' : 'muted'}`}>
                {counts[t.idx] >= state.settings.charadesRoundsPerTeam ? '✔ Performed' : `${counts[t.idx]}/${state.settings.charadesRoundsPerTeam} played`}
              </span>
              <div className="grow" />
              {t.idx === c.team ? <span className="tag green">ON STAGE</span> : (
                <button className="btn ghost small" disabled={drawing} onClick={() => selectTeam(t.idx)}><UserCheck size={14} /> Select</button>
              )}
            </div>
          </div>
        ))}
      </div>

      {showList && (
        <ListModal
          title="Movie List"
          onClose={() => setShowList(false)}
          items={state.movies.map((m) => ({ key: m.id, no: m.no, title: m.title, used: m.used }))}
        />
      )}
    </div>
  );
}

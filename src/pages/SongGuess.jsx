import { useEffect, useRef, useState } from 'react';
import {
  Play, Square, Timer, Check, X, SkipForward, ArrowRight, Dices, Eye, EyeOff, Pause, RotateCcw,
  Music2, AlertTriangle, Link2, ListMusic, PlayCircle, Trophy, Upload, Sparkles,
} from 'lucide-react';
import { useStore, POINTS_BONUS, POINTS_CORRECT } from '../store.jsx';
import { useDialogs } from '../components/Dialogs.jsx';
import TimerRing from '../components/TimerRing.jsx';
import RoundPanel from '../components/RoundPanel.jsx';
import ListModal from '../components/ListModal.jsx';
import YouTubePlayer from '../components/YouTubePlayer.jsx';
import AudioPlayer from '../components/AudioPlayer.jsx';
import { putAudio } from '../lib/audioStore.js';
import { songDone, teamInfo } from '../selectors.js';
import { pickRandom } from '../lib/random.js';
import { isPaused, isRunning, MUSIC_MS } from '../lib/timer.js';
import { youtubeId } from '../lib/youtube.js';
import { burst } from '../lib/confetti.js';
import { sfx } from '../lib/sfx.js';

const PHASE_LABEL = {
  idle: 'Ready for the next round',
  ready: 'Ready to play',
  music: 'Music playing',
  stopped: 'Music stopped · start the guessing timer',
  guess: 'Guess now!',
  timeup: "Time's up!",
  judged: 'Round complete',
};

export default function SongGuess() {
  const { state, dispatch } = useStore();
  const { confirm, toast } = useDialogs();
  const g = state.song;
  const info = teamInfo(state);
  const team = info[g.team];
  const song = state.songs.find((s) => s.id === g.songId);
  const [showAnswer, setShowAnswer] = useState(false);
  const [revealPlay, setRevealPlay] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const [showList, setShowList] = useState(false);
  const [embedErrors, setEmbedErrors] = useState({});
  const [urlDraft, setUrlDraft] = useState('');
  const playerRef = useRef(null);

  const vid = song ? youtubeId(song.videoUrl) : null;
  const [audioErrors, setAudioErrors] = useState({});
  // Everything plays inside the app: an attached audio file first, else an embedded YouTube video.
  const hasAudio = !!song?.audioName && !audioErrors[song.id];
  const embedOk = !hasAudio && !!vid && !embedErrors[vid];
  const playable = hasAudio || embedOk;
  const running = isRunning(g.timer);
  const inRound = !['idle', 'judged'].includes(g.phase);
  const available = state.songs.filter((s) => !s.used || state.settings.replayUsedSongs);

  // Hide the answer whenever a new song is chosen.
  useEffect(() => { setShowAnswer(false); setRevealPlay(false); setUrlDraft(song?.videoUrl || ''); }, [g.songId]);

  // Keep the embedded player in sync with the round: it only plays during the music phase.
  useEffect(() => {
    const p = playerRef.current;
    if (!p) return;
    if ((g.phase === 'music' && (running || g.buffering)) || revealPlay) p.play(false);
    else p.pause();
  }, [g.phase, running, g.buffering, revealPlay]);

  // Reveal Song: show the title & movie to everyone and let the song play on.
  const reveal = () => {
    setShowAnswer(true);
    setRevealPlay(true);
    playerRef.current?.play(false);
    sfx.reveal();
  };
  const canReveal = !!song && ['stopped', 'guess', 'timeup', 'judged'].includes(g.phase);

  const onStarted = () => dispatch({ type: 'SONG_STARTED' });

  // Songs are always picked at random from the unused ones.
  const startRound = () => {
    const pick = pickRandom(available);
    if (!pick) { toast('No unused songs left — enable "Replay used songs" in the Host Panel', 'error', 5000); return; }
    dispatch({ type: 'SONG_START_ROUND', songId: pick.id });
  };

  const changeSong = async () => {
    const pick = pickRandom(available.filter((x) => x.id !== g.songId));
    if (!pick) { toast('No other unused songs left', 'error'); return; }
    if (g.phase !== 'ready' && !(await confirm({ title: 'Change the song?', message: 'A new random song will be loaded for this team. The old one stays marked as used.', confirmText: 'Change song', danger: false }))) return;
    playerRef.current?.pause();
    setRevealPlay(false);
    dispatch({ type: 'SONG_CHANGE', songId: pick.id });
  };

  const play = () => {
    if (!song || !playable) return;
    playerRef.current?.play(true);
    dispatch({ type: 'SONG_PLAY' });
  };

  const judge = (correct) => {
    playerRef.current?.pause();
    dispatch({ type: 'SONG_JUDGE', correct });
    if (correct) { sfx.correct(); burst(); } else sfx.wrong();
  };

  const nextTeam = async (idx) => {
    if (inRound && !(await confirm({ title: 'Abandon this round?', message: 'The current round has not been scored yet.', confirmText: 'Move on' }))) return;
    if (inRound) dispatch({ type: 'SONG_SKIP' });
    setRevealPlay(false);
    dispatch({ type: 'SONG_NEXT_TEAM', idx });
  };

  const skip = async () => {
    if (['music', 'guess', 'stopped', 'timeup'].includes(g.phase)
      && !(await confirm({ title: 'Skip this song?', message: 'No points will be awarded. The song stays marked as used.', confirmText: 'Skip song' }))) return;
    playerRef.current?.pause();
    dispatch({ type: 'SONG_SKIP' });
  };

  const attachAudio = async (file) => {
    if (!file) return;
    try {
      await putAudio(song.id, file);
      setAudioErrors((e) => ({ ...e, [song.id]: undefined }));
      dispatch({ type: 'SONG_UPSERT', song: { id: song.id, audioName: file.name } });
      toast(`Audio attached to song #${song.no}`);
    } catch {
      toast('Could not save the audio file in this browser', 'error');
    }
  };

  const saveUrl = () => {
    if (urlDraft && !youtubeId(urlDraft)) { toast('That does not look like a YouTube video URL', 'error'); return; }
    dispatch({ type: 'SONG_UPSERT', song: { id: song.id, videoUrl: urlDraft.trim() } });
    toast(urlDraft ? 'Video URL saved — embedded playback enabled' : 'Video URL cleared');
  };

  const musicTimer = g.buffering ? null : ['music', 'stopped'].includes(g.phase) ? g.timer
    : ['guess', 'timeup', 'judged'].includes(g.phase) ? { duration: MUSIC_MS, remaining: 0 } : null;
  const guessTimer = ['guess', 'timeup'].includes(g.phase) ? g.timer : null;

  const usedCount = state.songs.filter((s) => s.used).length;

  return (
    <div className="page">
      <div className="page-head">
        <h2><Music2 /> Bollywood Song Guess</h2>
        <div className="row gap">
          <span className="count-badge">{state.songs.length - usedCount} unused / {state.songs.length} songs</span>
        </div>
      </div>

      {songDone(state) && (
        <div className="alert ok">
          <Trophy size={22} /> <span>Every team has played {state.settings.songRoundsPerTeam} round(s). Game 2 is complete!</span>
          <div className="grow" />
          <a className="btn gold" href="#/charades">Go to Dumb Charades <ArrowRight size={18} /></a>
        </div>
      )}


      <div className="game-layout">
        <section className="stage card">
          <div className="stage-top">
            <div>
              <div className="muted small">CURRENT TEAM</div>
              <div className="stage-team">{team.name}</div>
              {team.leader && <div className="muted">Leader: {team.leader}{team.members.length ? ` · ${team.members.join(', ')}` : ''}</div>}
            </div>
            <div className="stage-score">
              <div className="muted small">SONG SCORE</div>
              <div className="score-big">{state.scores.song[g.team]}</div>
            </div>
          </div>

          <div className={`phase-banner phase-${g.phase}`}>{g.buffering ? 'Loading song…' : PHASE_LABEL[g.phase]}</div>

          {g.interrupted && (
            <div className="alert warn">
              <AlertTriangle size={20} /> <span>This round was interrupted (page refreshed). Press <b>Resume</b> to continue the clock{g.phase === 'music' ? ' and music' : ''}, or <b>Reset Round</b>.</span>
            </div>
          )}

          {/* Song card */}
          <div className="song-card">
            {song ? (
              <>
                <div className="song-no">SONG #{song.no}{song.used && g.phase === 'idle' ? ' · played before' : ''}</div>
                {showAnswer ? (
                  <div className={`song-answer ${revealPlay ? 'revealed' : ''}`}>
                    <div className="song-title">{song.title}</div>
                    <div className="song-movie">Movie: {song.movie}</div>
                  </div>
                ) : (
                  <div className="song-hidden">Song &amp; movie hidden</div>
                )}
                <div className="row gap wrap center-row">
                  <button className="btn ghost small" onClick={() => setShowAnswer((v) => !v)}>
                    {showAnswer ? <><EyeOff size={16} /> Hide answer</> : <><Eye size={16} /> Peek (host)</>}
                  </button>
                </div>
              </>
            ) : (
              <div className="song-hidden">A random song will be picked</div>
            )}
          </div>

          {/* Player area — always inside the app */}
          {song && hasAudio && (
            <div className="player-box masked">
              <AudioPlayer
                key={song.id}
                ref={playerRef}
                songId={song.id}
                startAt={Number(song.startAt) || 0}
                onPlaying={onStarted}
                onError={() => {
                  setAudioErrors((e) => ({ ...e, [song.id]: true }));
                  toast('The attached audio file is missing from this browser — attach it again', 'error', 6000);
                }}
              />
              <div className="player-mask">
                <Music2 size={48} className={g.phase === 'music' && running ? 'pulse' : ''} />
                <span>{g.buffering ? 'Loading the song…' : g.phase === 'music' && running ? 'Now playing… listen closely' : 'Audio ready'}</span>
              </div>
            </div>
          )}
          {song && embedOk && (
            <div className={`player-box ${showVideo ? '' : 'masked'}`}>
              <YouTubePlayer
                key={vid}
                ref={playerRef}
                videoId={vid}
                startAt={Number(song.startAt) || 0}
                onState={(st) => { if (st === 1) onStarted(); }}
                onError={(code) => {
                  setEmbedErrors((e) => ({ ...e, [vid]: code }));
                  toast(code === 'api' ? 'The video player could not load (offline?). Attach an audio file instead.' : 'This video does not allow in-app playback. Attach an audio file or use another video link.', 'error', 7000);
                }}
              />
              {!showVideo && (
                <div className="player-mask">
                  <Music2 size={48} className={g.phase === 'music' && running ? 'pulse' : ''} />
                  <span>{g.buffering ? 'Loading the song…' : g.phase === 'music' && running ? 'Now playing… listen closely' : 'Player ready · video hidden'}</span>
                </div>
              )}
              <button className="btn ghost small mask-toggle" onClick={() => setShowVideo((v) => !v)}>
                {showVideo ? <><EyeOff size={14} /> Hide video</> : <><Eye size={14} /> Show video</>}
              </button>
            </div>
          )}
          {song && !playable && (
            <div className="alert warn">
              <AlertTriangle size={20} />
              <span>
                {vid ? 'This video cannot be played inside the app. ' : ''}
                Song #{song.no} has no music source yet. Attach an audio file below (recommended) or paste a YouTube video link.
              </span>
            </div>
          )}

          {song && (
            <details className="url-editor" open={!playable}>
              <summary><Link2 size={16} /> Music source for this song{hasAudio ? ` · ${song.audioName}` : vid ? ' · YouTube video' : ''}</summary>
              <div className="row gap wrap">
                <label className="btn ghost small">
                  <Upload size={16} /> {hasAudio ? 'Replace audio file' : 'Attach audio file'}
                  <input type="file" accept="audio/*" hidden onChange={(e) => { attachAudio(e.target.files[0]); e.target.value = ''; }} />
                </label>
                <span className="muted small">or</span>
                <input className="input grow" placeholder="YouTube video link (plays inside the app)" value={urlDraft} onChange={(e) => setUrlDraft(e.target.value)} />
                <button className="btn green small" onClick={saveUrl}>Save link</button>
              </div>
            </details>
          )}

          {/* Timers */}
          <div className="timers">
            <TimerRing timer={musicTimer} label="music" size={170} color="var(--green-bright)" doneText="STOP" beep={false} idleText="5" />
            <TimerRing timer={guessTimer} label="guess" size={240} idleText="15" />
          </div>
          {g.phase === 'timeup' && <div className="times-up">TIME'S UP!</div>}
          {g.phase === 'judged' && g.result && (
            <div className={`result ${g.result.correct ? 'good' : 'bad'}`}>
              {g.result.correct ? `CORRECT! +${g.result.points} points` : 'INCORRECT — 0 points'}
            </div>
          )}

          {/* Controls: only what the host needs at each step */}
          {g.phase === 'idle' && (
            <div className="controls">
              <button className="btn gold xl-btn" onClick={startRound}><PlayCircle size={26} /> Start Round</button>
            </div>
          )}
          {g.phase === 'ready' && (
            <div className="controls">
              <button className="btn red xl-btn" disabled={!playable} onClick={play}><Play size={26} /> Play Song</button>
              <button className="btn ghost" onClick={changeSong}><Dices size={18} /> Change Song</button>
            </div>
          )}
          {g.phase === 'music' && (
            <div className="controls">
              <button className="btn ghost big-btn" onClick={() => { playerRef.current?.pause(); dispatch({ type: 'SONG_STOP' }); }}><Square size={20} /> Stop Song</button>
              <span className="muted small">The 15s guessing timer starts as soon as the hint stops</span>
            </div>
          )}
          {g.phase === 'stopped' && (
            <div className="controls">
              <button className="btn gold xl-btn" onClick={() => { playerRef.current?.pause(); setRevealPlay(false); dispatch({ type: 'SONG_START_GUESS' }); }}><Timer size={26} /> Start Guessing Timer</button>
              <button className="btn ghost" disabled={!playable} onClick={play}><Play size={18} /> Play Again</button>
              <button className="btn ghost" onClick={changeSong}><Dices size={18} /> Change Song</button>
            </div>
          )}
          {['stopped', 'guess', 'timeup'].includes(g.phase) && (
            <div className="controls">
              <label className={`bonus-toggle ${g.bonus ? 'on' : ''}`}>
                <input type="checkbox" checked={g.bonus} onChange={() => dispatch({ type: 'SONG_TOGGLE_BONUS' })} />
                Movie name also correct (+{POINTS_BONUS})
              </label>
              <button className="btn green big-btn" onClick={() => judge(true)}><Check size={22} /> Correct (+{POINTS_CORRECT}{g.bonus ? `+${POINTS_BONUS}` : ''})</button>
              <button className="btn red big-btn" onClick={() => judge(false)}><X size={22} /> Incorrect</button>
            </div>
          )}
          {canReveal && (
            <div className="controls">
              <button className="btn gold big-btn" disabled={showAnswer && revealPlay} onClick={reveal}><Sparkles size={22} /> Reveal Song</button>
              {revealPlay && <button className="btn ghost" onClick={() => { playerRef.current?.pause(); setRevealPlay(false); }}><Square size={18} /> Stop Song</button>}
              {g.phase === 'judged' && <button className="btn gold big-btn" onClick={() => nextTeam()}><ArrowRight size={22} /> Next Team</button>}
            </div>
          )}

          <div className="controls minor">
            {isRunning(g.timer) && <button className="btn ghost small" onClick={() => dispatch({ type: 'SONG_PAUSE' })}><Pause size={16} /> Pause</button>}
            {isPaused(g.timer) && inRound && !g.buffering && <button className="btn green small" onClick={() => dispatch({ type: 'SONG_RESUME' })}><Play size={16} /> Resume</button>}
            {inRound && g.phase !== 'ready' && <button className="btn ghost small" onClick={() => { playerRef.current?.pause(); dispatch({ type: 'SONG_RESET_ROUND' }); }}><RotateCcw size={16} /> Reset Round</button>}
            {inRound && <button className="btn ghost small" onClick={skip}><SkipForward size={16} /> Skip Song</button>}
            {g.phase !== 'judged' && <button className="btn ghost small" onClick={() => nextTeam()}><ArrowRight size={16} /> Next Team</button>}
            <button className="btn ghost small" onClick={() => setShowList(true)}><ListMusic size={16} /> View Song List</button>
          </div>
        </section>

        <RoundPanel
          rounds={g.rounds}
          totalRounds={state.settings.songRoundsPerTeam}
          currentTeam={g.team}
          scores={state.scores.song}
          onPick={(idx) => (idx !== g.team ? nextTeam(idx) : null)}
        />
      </div>

      {showList && (
        <ListModal
          title="Song List"
          onClose={() => setShowList(false)}
          items={state.songs.map((x) => ({ key: x.id, no: x.no, title: x.title, sub: x.movie, used: x.used }))}
        />
      )}
    </div>
  );
}

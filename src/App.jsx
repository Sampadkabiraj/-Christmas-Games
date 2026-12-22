import { useEffect, useRef, useState } from 'react';
import { useStore } from './store.jsx';
import Header from './components/Header.jsx';
import Snow from './components/Snow.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Employees from './pages/Employees.jsx';
import Leaders from './pages/Leaders.jsx';
import Teams from './pages/Teams.jsx';
import SongGuess from './pages/SongGuess.jsx';
import Charades from './pages/Charades.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Winner from './pages/Winner.jsx';
import HostPanel from './pages/HostPanel.jsx';
import { setSoundEnabled, sfx } from './lib/sfx.js';

function useHashRoute() {
  const get = () => window.location.hash.replace(/^#\/?/, '');
  const [route, setRoute] = useState(get);
  useEffect(() => {
    const on = () => { setRoute(get()); window.scrollTo({ top: 0 }); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

/** Plays cues on timer phase changes, whichever page is open. */
function SoundWatcher() {
  const { state } = useStore();
  const prev = useRef({ song: state.song.phase, ch: state.charades.phase });
  useEffect(() => { setSoundEnabled(state.settings.sound); }, [state.settings.sound]);
  useEffect(() => {
    const p = prev.current;
    if (p.song !== state.song.phase) {
      if (state.song.phase === 'guess') sfx.start();
      if (state.song.phase === 'timeup') sfx.buzzer();
    }
    if (p.ch !== state.charades.phase && state.charades.phase === 'timeup') sfx.buzzer();
    prev.current = { song: state.song.phase, ch: state.charades.phase };
  }, [state.song.phase, state.charades.phase]);
  return null;
}

export default function App() {
  const route = useHashRoute();
  const [section, sub] = route.split('/');
  let page;
  switch (section) {
    case 'employees': page = <Employees />; break;
    case 'leaders': page = <Leaders />; break;
    case 'teams': page = <Teams />; break;
    case 'songs': page = <SongGuess />; break;
    case 'charades': page = <Charades />; break;
    case 'leaderboard': page = <Leaderboard />; break;
    case 'winner': page = <Winner />; break;
    case 'host': page = <HostPanel sub={sub} />; break;
    default: page = <Dashboard />;
  }
  return (
    <div className="app">
      <Snow />
      <SoundWatcher />
      <Header route={route} compact={!!section} />
      <main key={section}>{page}</main>
      <footer className="footer no-print">Merry Christmas &amp; a Happy New Year  ·  Progress is saved automatically on this computer</footer>
    </div>
  );
}

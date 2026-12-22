import { Home, Users, Shuffle, Music, Clapperboard, Trophy, Settings2, Crown, Volume2, VolumeX } from 'lucide-react';
import { useStore } from '../store.jsx';

export const NAV = [
  { to: '', label: 'Home', icon: Home },
  { to: 'employees', label: 'Players', icon: Users },
  { to: 'teams', label: 'Team Selection', icon: Shuffle },
  { to: 'songs', label: 'Song Guess', icon: Music },
  { to: 'charades', label: 'Dumb Charades', icon: Clapperboard },
  { to: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: 'winner', label: 'Winner', icon: Crown },
  { to: 'host', label: 'Host Panel', icon: Settings2 },
];

export default function Header({ route, compact }) {
  const { state, dispatch } = useStore();
  const section = route.split('/')[0];
  const active = section === 'leaders' ? 'teams' : section;
  return (
    <header className={`header ${compact ? 'compact' : ''}`}>
      <div className="title-wrap">
        <a href="#/" className="title-link">
          <h1 className="app-title">
            Christmas Party <span className="title-dash">–</span> 2026
          </h1>
        </a>
        {!compact && (
          <div className="ornament" aria-hidden="true"><span /><i>✦</i><span /></div>
        )}
        {!compact && <p className="subtitle">Let the Christmas Games Begin</p>}
      </div>
      <nav className="nav">
        {NAV.map(({ to, label, icon: Icon }) => (
          <a key={to} href={`#/${to}`} className={`nav-link ${active === to ? 'active' : ''}`}>
            <Icon size={18} /> <span>{label}</span>
          </a>
        ))}
        <button
          className="nav-link icon-only"
          title={state.settings.sound ? 'Mute sound effects' : 'Unmute sound effects'}
          onClick={() => dispatch({ type: 'SET_SETTING', key: 'sound', value: !state.settings.sound })}
        >
          {state.settings.sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
      </nav>
    </header>
  );
}

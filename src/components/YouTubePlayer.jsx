import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { loadYouTubeApi } from '../lib/youtube.js';

/**
 * Embedded YouTube player controlled through the official IFrame Player API.
 * Exposes play(seekToStart) and pause() via ref. Calls onError(code) when the
 * video cannot be embedded (codes 101/150 = owner disabled embedding) or the
 * API cannot load (offline).
 */
const YouTubePlayer = forwardRef(function YouTubePlayer({ videoId, startAt = 0, onError, onState }, ref) {
  const host = useRef(null);
  const player = useRef(null);
  const ready = useRef(false);
  const pending = useRef(null);
  const startRef = useRef(startAt);
  startRef.current = startAt;

  useEffect(() => {
    let cancelled = false;
    ready.current = false;
    const mount = document.createElement('div');
    host.current.appendChild(mount);
    loadYouTubeApi()
      .then((YT) => {
        if (cancelled) return;
        player.current = new YT.Player(mount, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: { start: startRef.current || 0, rel: 0, modestbranding: 1, playsinline: 1, controls: 1 },
          events: {
            onReady: () => {
              ready.current = true;
              if (pending.current) { pending.current(); pending.current = null; }
            },
            onError: (e) => onError?.(e.data),
            onStateChange: (e) => onState?.(e.data),
          },
        });
      })
      .catch(() => onError?.('api'));
    const hostEl = host.current;
    return () => {
      cancelled = true;
      try { player.current?.destroy(); } catch { /* ignore */ }
      player.current = null;
      ready.current = false;
      if (hostEl) hostEl.innerHTML = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  useImperativeHandle(ref, () => ({
    play(seek) {
      const run = () => {
        try {
          if (seek) player.current.seekTo(startRef.current || 0, true);
          player.current.playVideo();
        } catch { /* ignore */ }
      };
      if (ready.current && player.current) run(); else pending.current = run;
    },
    pause() {
      pending.current = null;
      if (ready.current && player.current) {
        try { player.current.pauseVideo(); } catch { /* ignore */ }
      }
    },
  }), []);

  return <div className="yt-host" ref={host} />;
});

export default YouTubePlayer;

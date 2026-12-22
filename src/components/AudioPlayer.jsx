import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { getAudio } from '../lib/audioStore.js';

/** Plays an attached audio file. Same play(seek)/pause() interface as YouTubePlayer. */
const AudioPlayer = forwardRef(function AudioPlayer({ songId, startAt = 0, onError, onPlaying }, ref) {
  const audio = useRef(null);
  const [src, setSrc] = useState(null);
  const startRef = useRef(startAt);
  startRef.current = startAt;

  useEffect(() => {
    let url;
    let cancelled = false;
    getAudio(songId)
      .then((blob) => {
        if (cancelled) return;
        if (!blob) { onError?.('missing'); return; }
        url = URL.createObjectURL(blob);
        setSrc(url);
      })
      .catch(() => onError?.('db'));
    return () => { cancelled = true; if (url) URL.revokeObjectURL(url); setSrc(null); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [songId]);

  useImperativeHandle(ref, () => ({
    play(seek) {
      const a = audio.current;
      if (!a) return;
      if (seek) a.currentTime = startRef.current || 0;
      a.play().catch(() => {});
    },
    pause() { audio.current?.pause(); },
  }), []);

  return src ? <audio ref={audio} src={src} preload="auto" onPlaying={onPlaying} /> : null;
});

export default AudioPlayer;

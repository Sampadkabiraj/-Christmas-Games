// Song audio files live in IndexedDB (localStorage is far too small for MP3s).
const DB = 'xmas-game-night-audio';
const STORE = 'songs';

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const r = fn(t.objectStore(STORE));
    t.oncomplete = () => { db.close(); resolve(r?.result); };
    t.onerror = () => { db.close(); reject(t.error); };
  });
}

export const putAudio = (songId, file) => tx('readwrite', (s) => s.put(file, songId));
export const getAudio = (songId) => tx('readonly', (s) => s.get(songId));
export const deleteAudio = (songId) => tx('readwrite', (s) => s.delete(songId));
export const clearAudio = () => tx('readwrite', (s) => s.clear());

const clean = (s) => s.toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Match uploaded files to songs: by leading number ("07 - Aankh Marey.mp3") or by title. */
export function matchFilesToSongs(files, songs) {
  const matches = [];
  const unmatched = [];
  const taken = new Set();
  for (const f of files) {
    const name = clean(f.name);
    const num = name.match(/^0*(\d{1,3})\b/);
    let song = num ? songs.find((s) => s.no === Number(num[1]) && !taken.has(s.id)) : null;
    if (!song) {
      song = songs
        .filter((s) => !taken.has(s.id) && name.includes(clean(s.title)))
        .sort((a, b) => b.title.length - a.title.length)[0];
    }
    if (song) { taken.add(song.id); matches.push({ file: f, song }); } else unmatched.push(f.name);
  }
  return { matches, unmatched };
}

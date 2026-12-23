# Christmas Party

Host-operated party app: Random Team Selection, Bollywood Song Guess, Bollywood Dumb Charades,
live leaderboard, host control panel and winner announcement.

## Run it

```bash
npm install      # first time only
npm run dev      # opens http://localhost:5173
```

For the party you can also build a static copy: `npm run build`, then `npm run preview`.

## Before the party

1. **Players** – no names are pre-entered (host: Sampad Kabiraj). Add everyone on the Players page, one at a time or by bulk upload (paste a list or upload a .txt/.csv). The host decides the number of teams on the spot (Leaders page → Team Setup).
2. **Songs** – all 70 songs have a YouTube video link that plays inside the app (needs internet). If a video has a long intro, set "Start s" for it in Host Panel → Songs. You can also attach audio files instead (Bulk upload audio, matched by number or title, e.g. `07 Aankh Marey.mp3`); audio works offline.
3. Use the same computer and browser on the night: progress and audio are saved in that browser.

## Rules built in

- Any number of teams (2–20, default 9), set on the spot by team count or players per team: a hand-picked leader plus random teammates.
- Both games run teamwise (Team 1, 2, 3 …): 5 rounds of Song Guess, 3 rounds of Dumb Charades.
- Song Guess: 5 s music, then a 15 s guessing timer starts automatically. +10 correct, +5 for the movie name.
- Dumb Charades: 120 s to act. +10 correct, +5 if guessed within 30 s.

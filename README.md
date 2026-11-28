# Lullock

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Lullock is a bedtime puzzle that dims you to sleep. One slow session: turn
the ring, rest its marker on each of the five stars until they fall asleep,
and watch the room grow darker and quieter with every star. When the last
star sleeps, a short breathing cue closes the night. No score, no timer, no
fail state, no fast action — just a calm wind down.

## Run it

```sh
python3 -m http.server --directory game 8080
```

Then open http://localhost:8080 in desktop Chrome. Drag the ring with the
mouse, or nudge it with the arrow keys. Press M to mute, R to begin again
after the breathing cue.

## The night, file by file

- `game/src/main.js` — the loop: title, play, breathing, done.
- `game/src/ring.js` — the slow ring: drag, nudge, damping, its speed cap.
- `game/src/stars.js` — the five stars and the rest-until-settled rule.
- `game/src/night.js` — the phases, the dimming, the breathing cue.
- `game/src/render.js` — everything the eye sees: sky, moon, dial, breath.
- `game/src/audio.js` — the pad, the chimes, the quieting (Web Audio, no files).
- `game/src/input.js` — mouse and keyboard, and nothing else.
- `game/src/shots.js` — review states for screenshots (`?shot=start|play|dim|breath`).
- `game/src/random.js` — the seeded sky, the same every session.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` with the house library.

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ArulAdiSanjaya/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ArulAdiSanjaya/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# NEON REEF — Tide Hunter

An original arcade game for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000) ($100, top 50 share).

You are Pip, a little lantern-glider defending a bioluminescent reef. Spike
urchins drift in from the dark, minefish telegraph and then charge, and
jellies split into two minis when popped. Grab pearls, chain kills for a
combo multiplier, and risk the close shot: a kill made up close pays **DOUBLE**
("BRAVE x2"). Three hearts stand between you and the deep — clear every wave
to dive deeper.

## How to play

Serve `game/` with any static server (or `node serve.ts`) and open
`game/index.html` in desktop Chrome. No network requests, no libraries, no
build step — just files. WebAudio synth sounds only.

| Key | Action |
| --- | --- |
| WASD / arrow keys | Swim |
| Mouse | Aim |
| Click / Space | Fire harpoon |
| P | Pause |
| M | Mute |
| R | Restart |
| Enter / click | Dive in (title screen) |

## Scoring

- Urchin +100, minefish +150, jelly +200, mini +50, pearl +50
- Combo: every 5 unbroken kills raises the multiplier (up to x5); taking a
  hit resets it
- Brave bonus: any kill within close range pays double
- Wave clear bonus: +250 × wave number

## Layout

- `game/index.html` — the page (canvas + module script)
- `game/src/config.js` — tuning constants, wave composition, scoring
- `game/src/rng.js` — seeded random numbers
- `game/src/input.js` — keyboard + mouse (canvas-scaled aim)
- `game/src/audio.js` — WebAudio synth SFX + ambient pad
- `game/src/entities.js` — glider, harpoons, foes, pearls, particles, scoring
- `game/src/waves.js` — wave director: spawn order, edge spawns, escalation
- `game/src/render.js` — reef, sprites, HUD, title / pause / game-over screens
- `game/src/shots.js` — deterministic `?shot=` scenes for screenshots
- `game/src/main.js` — game loop, state machine, collisions
- `main.ts` — the entry program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` with the kit's `vendor/makefun-game.ts`
- `screenshots/` — 4 real renders of the game, staged with `?shot=` presets

## License

MIT — see [LICENSE](LICENSE).

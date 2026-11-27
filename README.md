# Gobble Run — Gus the Turkey's Great Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/testheroku000012-hub/turkey-run-game-frey/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/testheroku000012-hub/turkey-run-game-frey/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming, the farmer is hungry, and Gus the turkey is not
having it. A complete 2D side-scrolling escape game that plays offline in a
desktop browser from its own static files: jump the ovens, fences and hay
bales, slide under the farmer's thrown carving knives, grab corn, pumpkin pie
and golden feathers, and outrun the farmer through the farmyard, the barn and
the kitchen to the forest gate at 1000 metres. Three stumbles and dinner is
served.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network request, no dependencies: `game/index.html` plus
its ES modules under `game/src/`, all art drawn on canvas, all sound
synthesized with the Web Audio API.

## Play

- **Space / ↑ / click** — jump (press again mid-air for a double jump)
- **↓ / S / low click** — slide under the flying carving knives
- **P** — pause · **M** — mute · **R** — restart · **Enter** — start

HUD: score, distance to the forest gate, three hearts, the stage, and a
farmer-proximity bar — when it fills red, he is right behind you.

## Screenshots

`shots.json` lists the four deterministic scenes (`?shot=start|play|kitchen|end&seed=7`):
the title screen, a mid-run farmyard, the kitchen stage with knives in the
air, and the escaped end screen. Each is a real render of the game's own code.

## Layout

- `main.ts` — the make.fun entrypoint: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with `vendor/makefun-game.ts`
- `game/` — the playable game (static files)
- `game/src/` — one job per file: `config`, `random`, `audio`, `input`,
  `world` (simulation), `render` (canvas drawing), `shots` (screenshot
  scenes), `main` (loop and screens)
- `screenshots/` — 4 real renders of the game
- `serve.ts` — tiny local static server for playtesting

---

<sub>Entered on [make.fun](https://make.fun/?ref=rcae6s1a&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>

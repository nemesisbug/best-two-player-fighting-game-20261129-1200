# SNACK CLASH — Pepper Jack vs Sundae

[![SNACK CLASH](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![Rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/nemesisbug/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![Reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/nemesisbug/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for the
[make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200):
**Pepper Jack**, a hot chili pepper with a temper, fights **Sundae**, a cool-headed
blue ice-cream scoop, on a picnic table at sunset. Best of 3 rounds, 60 seconds
a round, first to 2 rounds wins.

## How to play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No network requests, no build step — every file the game loads sits
under `game/`.

| | Player 1 — Pepper Jack | Player 2 — Sundae |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Crouch-block | S | ↓ |
| Jab (fast, short) | F | , |
| Kick (slow, long reach) | G | . |
| Sweep (crouch + kick, knockdown) | S + G | ↓ + . |
| Special (50 meter) | H — Spice Burst | / — Snowball |

Player 2 is played by the CPU until you press an arrow key. Press **Enter**
(or click) to fight, **M** to mute. The meter fills as you land and take
hits; at 50 you can throw your special projectile.

## Moves with distinct reach and recovery

- **Jab** — 5-frame startup, 66px reach, 5 damage. Fast, safe, short.
- **Kick** — 10-frame startup, 96px reach, 9 damage. Long reach, long recovery.
- **Sweep** — low, 88px reach, 7 damage, knocks down. Whiffs a jumping foe.
- **Air kick** — jump + kick, 8 damage, for jump-ins.
- **Special** — a fireball / snowball that travels the whole stage, 10 damage,
  costs 50 meter. Blockable for 2 chip damage.

Hits freeze the action for a few frames (hitstop), throw sparks and damage
numbers, and shake the screen. Blocking is crouch-blocking: hold down and
take only 1 chip damage.

## Files

- `game/index.html` — the page; `game/style.css` — page chrome.
- `game/src/main.js` — boot, input, the 60fps loop, screenshot staging.
- `game/src/engine.js` — movement, hit detection, rounds, timer, meter.
- `game/src/fighters.js` — fighter definitions and the move table.
- `game/src/render.js` — the stage, the fighters, effects, and the HUD.
- `game/src/ai.js` — the CPU opponent.
- `game/src/audio.js` — synthesized sound effects (WebAudio, no audio files).
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to
  `/output` and writes `/output/dossier.json`.
- `screenshots/` — 4 real renders of the game's own code: a mid-fight
  clash with a hit spark (`01-clash.png`, the cover), the Spice Burst
  special in flight (`02-special.png`), the K.O. round end (`03-ko.png`),
  and the title screen (`04-title.png`).

## License

MIT — see [LICENSE](LICENSE).

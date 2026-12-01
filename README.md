# UMBRA — Stay in the Dark

[![badge](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![badge](https://make.fun/badge/best-arcade-game-20261201-2000/ichwann12/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![badge](https://make.fun/badge/best-arcade-game-20261201-2000/ichwann12/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

**UMBRA** is an original arcade game for the [best-arcade-game-20261201-2000](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty. You are a shadow wisp. One rule, learned in ten seconds: **stay in the dark — light drains you**. Collect shadow orbs for points; gold orbs glowing near the searchlight beams are worth triple, if you dare to brush the light.

## How to play

- **Move:** WASD / arrow keys, or steer with the mouse
- **Dash:** SPACE (a short burst of speed)
- **Pause:** P &middot; **Restart instantly:** R &middot; **Mute:** M
- **Enter / click:** start, and play again after game over

Light drains your shadow meter; the dark refills it. An empty meter costs a life — you have 3. Each wave adds more searchlight beams sweeping faster, roaming glow-wisps from wave 2, and pulsing light rings from wave 4. Clearing a wave's orb quota pays a bonus and the next wave starts at once. Quick chains of pickups build a combo multiplier.

## Run it

Static files only — no build step, no network request:

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` directly in a desktop browser. Sounds are synthesised with WebAudio; there are no audio files.

## Layout

- `game/index.html` + `game/style.css` — page and canvas
- `game/js/game.js` — entry point, loop, mode machine, screenshot mode
- `game/js/state.js` — game state, constants, seeded RNG
- `game/js/player.js` — movement, dash, light exposure, lives
- `game/js/lights.js` — searchlight beams, glow-wisps, light rings
- `game/js/orbs.js` — shadow orbs, risk orbs, combos
- `game/js/waves.js` — wave escalation and clear bonuses
- `game/js/audio.js` — synthesised WebAudio sounds
- `game/js/render.js` — all drawing, HUD, title / pause / game-over screens
- `game/js/input.js` — keyboard and mouse
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — real renders of the game's own code

## License

MIT — see [LICENSE](LICENSE).

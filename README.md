# Hammer & House

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/kaizenai-Mentor/curling-game/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/kaizenai-Mentor/curling-game/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

A complete curling match for the make.fun best curling game bounty.
You skip the red stones against a rival gold skip over four ends,
six stones each per end, on a top-down sheet with the house, hog
line and back line. The scoreboard carries the end, the hammer and
the running score at all times.

Stones slide and curl believably — the curl grows as the stone
slows — and sweeping visibly bends the line: scrub the brush ahead
of your stone and it carries farther and straighter, brush trail
and all. Draws, guards and take-outs are all worth playing, the
rival skip reads the house and calls its shots, the hammer passes
to the team that did not score, and a blank end keeps it put.
Hogged stones are removed, counting stones ring gold, and every
end is scored by the closest stones to the button.

## Play

Open `game/index.html` in a desktop browser, or serve it:

```
node serve.ts   # then http://localhost:8080
```

- **Mouse** — aim (the dotted line predicts the curling path)
- **Hold + release** — set the weight and throw (DRAW marker on the meter)
- **Q / E** — curl left / right
- **Sweep** — scrub the mouse ahead of the sliding stone, or hold **SPACE**
- **Arrow keys** — fine aim · **M** — sound · **R** — restart
- Touch: drag to aim, hold and release to throw, scrub to sweep.

## Structure

- `game/src/config.js` — sheet geometry, teams, match constants
- `game/src/physics.js` — friction, curl, sweeping, collisions, aim prediction
- `game/src/ai.js` — rival skip shot selection and end scoring
- `game/src/render.js` — ice, house, stones, brush trail, scoreboard
- `game/src/audio.js` — synthesised rumble, clack, swish and chime
- `game/src/main.js` — match flow, input, turn order, screenshot scenes
- `main.ts` — hands the game and screenshots in with the kit dossier
- `vendor/makefun-game.ts` — the kit library, unchanged

No network requests, no libraries, no build step. Sound is
synthesised with WebAudio; art is drawn on canvas.

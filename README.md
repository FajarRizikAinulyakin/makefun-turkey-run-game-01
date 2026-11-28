[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/FajarRizikAinulyakin/makefun-turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/FajarRizikAinulyakin/makefun-turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

# GOBBLE DASH — The Great Thanksgiving Escape

An entry for [make.fun's **turkey-run-game-01**](https://make.fun/bounty/turkey-run-game-01) ("Make the best turkey escape game").

> Thanksgiving is coming. Farmer Bram has the oven lit and the carving knife
> sharpened. You are Gobbles the turkey. Run **1000 m** from the farmyard,
> through the old barn and the farmhouse kitchen, to the forest — and don't
> get caught.

## Play it

Serve `game/` with any static file server (no build step, no network requests)
and open `game/index.html` in a desktop browser:

```sh
node serve.ts
# then open http://localhost:8080
```

## How to play

| Control | Action |
| --- | --- |
| WASD / arrow keys | Run |
| Hold the mouse | Steer toward the pointer |
| Space / Shift | Dash (brief burst + invulnerability, 2.4 s cooldown) |
| P / Esc | Pause |
| M | Mute |
| Enter / R | Start / run again |

## The game

- **Top-down escape runner.** The farm scrolls past as Gobbles runs north;
  distance, score and stage are always in view.
- **A farmer who chases, surges and tires.** Farmer Bram hunts Gobbles down
  from below: he sprints in bursts, then pants, then chases again — and a
  rubber band keeps him in the race when he falls behind. Get caught and you
  lose a life and get knocked forward; lose all 3 and it's dinner.
- **Four stages that grow harder:** The Farmyard (fences, hay, pumpkins),
  The Old Barn (tighter fences), The Farmhouse Kitchen (lit ovens and
  sweeping carving knives), The Forest Edge (the final sprint home).
- **Dodge or die:** fences with a single gap, hay bales, pumpkins, trees,
  glowing ovens and carving knives sweeping across the run.
- **Collectibles:** corn (+10), a rare golden feather (+50), a slice of
  pumpkin pie (+1 life). Stage bonuses (+100) reward pushing on.
- **Feel and polish:** dash with i-frames, screen shake, feather bursts,
  floating score text, a "FARMER BRAM IS CLOSE!" warning with a direction
  arrow, stage banners, synthesized WebAudio effects and a harvest-time
  music loop (no audio files), pause, best-score memory, and a live HUD
  (score, best, distance bar with stage marks, hearts, dash meter).
- **Complete loop:** title screen → play → pause → escaped or caught end
  screen, each with a restart. Screenshots in `screenshots/` show the
  whole loop.

## Screenshots

The four screenshots are deterministic renders of the game's own code, staged
with `?shot=<scene>&seed=1` (see `shots.json` and `game/src/shots.js`):

1. `1-start.jpg` — title screen over a live farmyard
2. `2-play.jpg` — mid-run in the farmyard, farmer in pursuit, HUD live
3. `3-kitchen.jpg` — mid-run in the kitchen stage, oven and knife in frame
4. `4-end.jpg` — caught end screen with score and restart

## Structure

```
game/
  index.html          page shell (canvas + status line, no external refs)
  src/
    config.js         tuning, palette, stage table, scroll/difficulty curves
    random.js         seeded RNG (mulberry32) — repeatable scenes
    audio.js          WebAudio synth: effects + music, no audio files
    input.js          keyboard + mouse, one-shot action flags
    world.js          rules: turkey, farmer AI, spawns, collisions, scoring
    autopilot.js      the bot that plays the screenshot scenes
    shots.js          deterministic ?shot= staging (start/play/kitchen/end)
    render.js         all drawing: farm, turkey, farmer, HUD, screens
    main.js           boot, fixed-step loop, screens, sound wiring
main.ts               Node 22 program: copies game/ + screenshots/ to /output
                      and writes dossier.json via vendor/makefun-game.ts
vendor/makefun-game.ts  make.fun's dossier library, unchanged from the kit
```

The game is original work written for this bounty: its own name, art (drawn in
code), sounds (synthesized), and rules. It uses only the standard library on
the Node side and no libraries at all in the browser.

## License

MIT — see [LICENSE](LICENSE).

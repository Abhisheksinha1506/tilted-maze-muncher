# Build Plan — Tilted Maze Muncher

## Platform decision

Browser (HTML5 Canvas + Web Audio).

## Architecture

- `game/js/data.js` — static data: maze ASCII, ghost defs, tunables.
- `game/js/sim.js` — pure simulation: grid movement, pellet eating,
  ghost AI (scatter/chase/frightened/eyes), lives, score. No DOM.
- `game/js/render.js` — isometric Canvas renderer; depth-sorted walls,
  entities, pellets; driven by sim state + clock.
- `game/js/game.js` — DOM shell: screens (title/briefing/play/pause/
  end), input, HUD, Web Audio SFX, localStorage best score.
- `game/index.html`, `game/css/style.css` — shell + presentation.
- `game/tests/smoke.js` — Node smoke test over the real sim.

## Verification

- `node --check` on all JS files (lint gate).
- `node game/tests/smoke.js` — boot, movement, pellets, fright, ghost
  eat, death/respawn, win, lose, AI movement, 60s soak.
- BFS check at dev time: all pellets reachable from player start.
- Manual browser check optional; sim is authoritative.

## Cycles

Max 12 build-fix cycles per batch-config. First smoke run exposed a
real bug (ghost spawn overlapping player start → instant death) and a
test-helper bug (step count assumed 60fps vs 120Hz sim); both fixed.

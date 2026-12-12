# Playtest — Tilted Maze Muncher

## Automated (headless)

`node game/tests/smoke.js` — PASS. Covers:

- Boot → playing state, 201 pellets placed.
- Player movement + pellet eating (score increases).
- Power pellet → frightened mode → ghost eaten → eyes → combo score.
- Ghost contact → dying → life lost → respawn → playing.
- All pellets cleared → `won` (LEVEL CLEAR).
- Lives exhausted → `lost` (GAME OVER).
- Ghost AI moves and chooses directions; positions stay finite.
- 60-second idle soak — sim stable, no NaN, no stuck states.

## Manual checklist (browser)

- [ ] Title → NEW GAME → briefing → START reaches play screen.
- [ ] Maze renders isometrically; walls extruded; entities bob.
- [ ] Arrow keys and WASD both steer; buffered turns feel right.
- [ ] Pellets disappear and score climbs; power pellets flash.
- [ ] Power pellet → ghosts turn blue; touching one scores combo.
- [ ] Eaten ghost shows eyes-only and returns to center house.
- [ ] Ghost contact → death freeze → life lost → positions reset.
- [ ] Clearing all pellets → LEVEL CLEAR screen with stats.
- [ ] 3 deaths → GAME OVER screen; PLAY AGAIN restarts cleanly.
- [ ] Esc/P pauses and resumes; M toggles mute.
- [ ] Best score persists across reload.

## Known rough edges accepted for beta scope

- Eyes return via greedy pathfinding — can hug walls.
- No tunnel wrap row; maze edges are solid.
- Ghost release from house is instant at spawn (no exit delay).

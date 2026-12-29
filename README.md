# Tilted Maze Muncher

![Concept art: A yellow muncher rounds a glowing isometric maze as three ghosts give chase and a fourth turns blue.](docs/concept-art.svg)

Isometric maze chase: eat every pellet, dodge four ghosts with different habits, and turn the tables with power pellets.

> Inspired by an older game. It is not affiliated with or endorsed by that game's creators or rights holders.

**Play it:** https://tilted-maze-muncher.vercel.app

![tilted-maze-muncher Architecture](docs/architecture.svg)

<details>
<summary>Technical Architecture &amp; Audit Flowchart (Mermaid)</summary>

```mermaid
flowchart TB
    subgraph Entry["1. Entry & Interface (JavaScript/HTML)"]
        UI["render.js, fx.js"]
    end
    subgraph Core["2. Audited Code Modules"]
        Logic["sky, base, wall, pill"]
    end
    subgraph Data["3. State, Assets & Integrations"]
        Store["Three.js"]
        Audit["[AUDIT] No CI/CD workflow (.github/workflows)"]
    end
    UI -->|"Invokes / Events"| Logic
    Logic -->|"Reads / Writes"| Store
    Logic -.->|"Audit Finding"| Audit
```

</details>

## Features

- **Isometric maze** — 19×21 hand-laid symmetric level, 201 pellets and
  4 power pellets, all verified reachable.
- **Four ghost personalities** — distinct chase behaviors (direct
  pursuit, ahead-of-player ambush, flanking vector, shy-retreat)
  cycling through scatter and chase phases on a schedule.
- **Power pellet mode** — ghosts turn blue and flee randomly for six
  seconds; eating them scores escalating combos (200/400/800/1600).
- **Eaten-ghost return** — consumed ghosts become floating eyes that
  pathfind back to the ghost house and revive.
- **Three lives, one level** — ghost contact costs a life with a death
  freeze and position reset; clearing every pellet wins the level.
- **Persistent best score** — stored in `localStorage`.
- **Synthesized audio** — pellet chimes, power sweeps, death and win
  stingers via Web Audio oscillators; mutable with `M`.
- **Pause, mute, keyboard-first controls** — playable start to finish
  with arrows or WASD.

## How to Play

The goal is simple: clear the maze. Every small pellet is worth 10
points, every power pellet 50. Ghosts hunt you constantly — unless
you've just eaten a power pellet, in which case they turn blue and
become the prey for a few seconds.

### Controls

| Input | Action |
|---|---|
| Arrow keys / WASD | Move (buffered — direction applies at the next tile center) |
| Esc or P | Pause / resume |
| M | Mute / unmute |
| Enter/click | Activate menu buttons |

Movement is tile-based: you travel corridor to corridor and can reverse
direction instantly, but only turn at intersections. There is no jump
button and no sprint — survival is positioning, not speed.

## Getting Started

### Requirements

Any modern browser (Chrome, Firefox, Safari, Edge). No install, no
server strictly required — `game/index.html` works from `file://`,
though serving over HTTP is recommended.

### Run

```bash
cd game
python3 -m http.server 8000
# open http://localhost:8000
```

### Tests

The simulation is DOM-free, so the full ruleset runs headlessly:

```bash
cd game
node tests/smoke.js
```

The smoke test exercises movement, pellet eating, power-pellet fright,
ghost eating, death and respawn, the win path, the lose path, ghost AI
movement, and a 60-second stability soak.

## Game Content

One level — matching the beta's "one level" claim. The maze is original: a symmetric 19×21 layout with a central ghost house, side corridors, and four power pellets in the corners.

## Project Structure

```
├── game/                  # the playable game (open game/index.html)
│   ├── index.html         # shell: screens, HUD, canvas
│   ├── css/style.css      # presentation
│   └── js/
│       ├── data.js        # maze, ghosts, tunables (GF_DATA)
│       ├── sim.js         # pure simulation core (GF_SIM)
│       ├── render.js      # isometric canvas renderer (GF_RENDER)
│       └── game.js        # input, screens, audio (GF)
│   └── tests/smoke.js     # headless Node test of the sim
├── wiki/                  # knowledge base (md + self-contained index.html)
├── docs/                  # BUILD_PLAN, PLAYTEST, KNOWN_ISSUES
├── README.md              # this file
├── DESCRIPTION.txt        # one-line repo description
├── TOPICS.txt             # GitHub topics
├── LICENSE                # MIT
└── TODO.md                # future work
```

## Development

Plain ES5-style JavaScript modules attached to `globalThis` — no
bundler, no framework, no npm dependencies. `node --check` lints every
file; `node tests/smoke.js` is the smoke gate. Simulation balance
lives in `game/js/data.js` (`speeds`, `frightenedTime`, `modeSchedule`,
`points`, `lives`).

## Roadmap and Known Issues

See `docs/KNOWN_ISSUES.md` for the current list. Highlights: eyes
pathfinding is greedy (can look mechanical), the mode schedule is a
single fixed pattern, and there is no level-select since the beta had
one level.

## Credits

- Code, art and text in this repository: the project author, with AI assistance.

## License

MIT, see [LICENSE](LICENSE). It covers this project's own code, art and text.

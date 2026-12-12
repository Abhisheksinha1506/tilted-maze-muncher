/*
   Original maze/layout; mechanics inspired by the documented demo (isometric
   maze, pellets, power pellets, ghosts that turn blue). */
(function (root) {
  "use strict";

  // 19 x 21 maze. '#'=wall '.'=pellet 'o'=power pellet ' '=floor(no pellet)
  const MAZE = [
    "###################",
    "#........#........#",
    "#o##.###.#.###.##o#",
    "#.................#",
    "#.##.#.#####.#.##.#",
    "#....#...#...#....#",
    "####.###.#.###.####",
    "#......#...#......#",
    "#.####.#.#.#.####.#",
    "#.#....#...#....#.#",
    "#.#.##.#####.##.#.#",
    "#...#.........#...#",
    "###.#.###.###.#.###",
    "#...#.........#...#",
    "#.#.##.#####.##.#.#",
    "#.#....#...#....#.#",
    "#.####.#...#.####.#",
    "#......#...#......#",
    "####.###...###.####",
    "#.................#",
    "###################"
  ];

  const DATA = {
    maze: MAZE,
    cols: 19, rows: 21,
    playerStart: { x: 9, y: 11 },
    ghostSpawns: [ {x:9,y:7}, {x:7,y:11}, {x:11,y:11}, {x:9,y:12} ],
    ghosts: [
      { name: "Rusty", color: "#ff5a5a", scatter: { x: 17, y: 1 } },
      { name: "Rosy",  color: "#ffb8de", scatter: { x: 1,  y: 1 } },
      { name: "Misty",   color: "#4dd0e1", scatter: { x: 17, y: 19 } },
      { name: "Tango",  color: "#ffb347", scatter: { x: 1,  y: 19 } }
    ],
    speeds: {
      player: 5.6, ghost: 5.1, ghostFright: 3.1, ghostEyes: 9,
      playerFrightBoost: 0.15
    },
    frightenedTime: 6.0,
    modeSchedule: [ { mode: "scatter", t: 7 }, { mode: "chase", t: 20 }, { mode: "scatter", t: 7 }, { mode: "chase", t: 20 }, { mode: "scatter", t: 5 }, { mode: "chase", t: Infinity } ],
    lives: 3,
    points: { pellet: 10, power: 50, ghostBase: 200 },
    deathFreeze: 1.6,
    colors: {
      wallTop: "#1b3a5c", wallL: "#12283f", wallR: "#0d1e33",
      floor: "#050a12", pellet: "#ffd9a0", power: "#ffe9c4",
      player: "#ffe066", fright: "#4d7dff", eyes: "#ffffff"
    }
  };

  root.GF_DATA = DATA;
  if (typeof module !== "undefined" && module.exports) module.exports = DATA;
})(typeof window !== "undefined" ? window : globalThis);

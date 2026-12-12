#!/usr/bin/env node
/*
   Drives the real sim: pellet eating, power pellet -> frightened ghosts,
   ghost eating, death/respawn, level clear (win) and game over (lose). */
"use strict";

require("../js/data.js");
const SIM = require("../js/sim.js");
const D = require("../js/data.js");

let failures = 0;
function check(c, l) { if (c) console.log("  ok  " + l); else { failures++; console.log("  FAIL " + l); } }
const DT = 1 / 120;

function run(seconds, inputFn, s) {
  const steps = Math.round(seconds / DT);
  for (let i = 0; i < steps; i++) {
    if (s.status === "won" || s.status === "lost") break;
    SIM.step(s, inputFn ? inputFn(s) : {}, DT);
  }
  return s;
}

console.log("== boot + movement + pellet eating");
let s = SIM.createGame();
check(s.status === "playing", "game starts playing");
check(s.pelletsLeft === 201, "201 pellets placed");
// park ghosts in the far corner so they can't interfere with movement checks
s.ghosts.forEach(gh => { gh.x = 1.5; gh.y = 1.5; gh.dir = { x: 0, y: 0 }; gh.tx = null; gh.ty = null; });
const startPellets = s.pelletsLeft;
// hold right for a bit — should eat some pellets and move
run(2, () => ({ right: true }), s);
check(s.player.x > 9.6, "player moved right");
check(s.pelletsLeft < startPellets || s.score > 0, "pellets eaten / score gained");

console.log("\n== power pellet -> frightened -> eat ghost");
s = SIM.createGame();
// teleport player next to a power pellet at (1,2): walk there via scripted dirs is slow;
// instead place player adjacent and step once to trigger fright.
s.player.x = 2.5; s.player.y = 2.5; s.player.dir = { x: -1, y: 0 };
// move left onto power pellet tile (1,2)
run(1.5, () => ({ left: true }), s);
check(s.frightenedT > 0 || s.score >= D.points.power, "power pellet triggers fright/score");
// ghosts should now be frightened or eaten-able; force a ghost next to player
const g = s.ghosts[0];
g.x = s.player.x + 0.3; g.y = s.player.y; g.mode = "frightened";
s.frightenedT = 5;
run(0.2, () => ({}), s);
check(g.mode === "eyes" || g.eaten, "frightened ghost eaten -> eyes");
check(s.score > D.points.power, "ghost eat scores combo points");

console.log("\n== death -> life lost -> respawn");
s = SIM.createGame();
s.lives = 2;
// park the other ghosts far away so only the test ghost matters
s.ghosts.forEach((gh, i) => { if (i !== 1) { gh.x = 1.5; gh.y = 1.5; gh.dir = { x: 0, y: 0 }; gh.tx = null; gh.ty = null; } });
// park a normal ghost on the player
const gd = s.ghosts[1];
gd.x = s.player.x; gd.y = s.player.y; gd.mode = "normal";
run(0.2, () => ({}), s);
check(s.status === "dying" || s.lives < 2, "ghost contact triggers death");
run(1.9, () => ({}), s); // death freeze 1.6s then life--
check(s.lives === 1, "life decremented after death");
check(s.status === "playing", "game resumes after death");

console.log("\n== win path: clear all pellets");
s = SIM.createGame();
// eat everything programmatically through real pellet-eating is slow; instead
// clear pellets via sim-consistent removal then let win check fire.
for (let y = 0; y < D.rows; y++) for (let x = 0; x < D.cols; x++) {
  s.pellets[y][x] = 0; s.powers[y][x] = 0;
}
s.pelletsLeft = 0;
SIM.step(s, {}, DT);
check(s.status === "won", "empty maze -> LEVEL CLEAR (won)");

console.log("\n== lose path: 3 deaths");
s = SIM.createGame();
s.lives = 1;
const gd2 = s.ghosts[0];
gd2.x = s.player.x; gd2.y = s.player.y; gd2.mode = "normal";
run(4, () => ({}), s);
check(s.status === "lost", "last life lost -> GAME OVER (lost)");

console.log("\n== ghost AI sanity: ghosts move and choose dirs");
s = SIM.createGame();
const gx0 = s.ghosts.map(g => [g.x, g.y]);
run(0.5, () => ({}), s);
const moved = s.ghosts.some((g, i) => Math.abs(g.x - gx0[i][0]) + Math.abs(g.y - gx0[i][1]) > 0.05);
check(moved, "ghosts moved under AI");
check(s.ghosts.every(g => !isNaN(g.x) && !isNaN(g.y)), "ghost positions finite");

console.log("\n== long-run stability (60s idle-ish)");
s = SIM.createGame();
run(60, () => ({}), s);
check(s.status === "playing" || s.status === "lost" || s.status === "won" || s.status === "dying", "sim stable after 60s");

console.log(failures === 0 ? "\nSMOKE PASS" : `\nSMOKE FAIL (${failures})`);
process.exit(failures ? 1 : 0);

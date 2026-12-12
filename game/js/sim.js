/*
   Grid-based maze game: pellets, power pellets, 4 ghost AIs
   (scatter/chase/frightened/eyes), lives, score. No DOM — Node-testable. */
(function (root) {
  "use strict";

  const D = root.GF_DATA;
  const W = D.cols, H = D.rows;
  const DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  const DIR_LIST = [DIRS.up, DIRS.down, DIRS.left, DIRS.right];

  const wall = (x, y) => x < 0 || y < 0 || x >= W || y >= H || D.maze[y][x] === "#";
  const center = (t) => t + 0.5;
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

  function openDirs(x, y, except) {
    const out = [];
    for (const d of DIR_LIST) {
      if (except && d.x === -except.x && d.y === -except.y) continue;
      if (!wall(Math.floor(x + d.x), Math.floor(y + d.y))) out.push(d);
    }
    return out;
  }

  function createGame() {
    // pellet grids: 1 = pellet, 2 = power pellet
    const pellets = [], powers = [];
    let left = 0;
    for (let y = 0; y < H; y++) {
      pellets.push(new Array(W).fill(0)); powers.push(new Array(W).fill(0));
      for (let x = 0; x < W; x++) {
        const c = D.maze[y][x];
        if (c === ".") { pellets[y][x] = 1; left++; }
        else if (c === "o") { powers[y][x] = 1; left++; }
      }
    }
    const mkEnt = (x, y) => ({
      x: center(x), y: center(y), dir: { x: 0, y: 0 }, tx: null, ty: null,
      decided: false
    });
    const player = mkEnt(D.playerStart.x, D.playerStart.y);
    player.want = null;
    const ghosts = D.ghosts.map((g, i) => {
      const sp = D.ghostSpawns[i % D.ghostSpawns.length];
      const e = mkEnt(sp.x, sp.y);
      e.name = g.name; e.color = g.color; e.scatter = g.scatter;
      e.mode = "normal"; e.eaten = false; e.bob = Math.random() * 6;
      return e;
    });
    return {
      status: "playing", freezeT: 0, pelletsLeft: left,
      pellets, powers, player, ghosts,
      score: 0, lives: D.lives, combo: 0,
      frightenedT: 0, modeIdx: 0, modeT: D.modeSchedule[0].t,
      time: 0, deathT: 0
    };
  }

  function setTarget(e, dx, dy) {
    e.tx = center(Math.floor(e.x) + dx);
    e.ty = center(Math.floor(e.y) + dy);
    e.decided = false;
  }

  /* choose next direction at a tile center; returns dir or null to wait */
  function decideDir(e, s, isPlayer) {
    const x = Math.floor(e.x), y = Math.floor(e.y);
    // eyes pathfind back to the ghost house, may reverse freely
    if (e.mode === "eyes") {
      const opts = openDirs(e.x, e.y, null);
      if (!opts.length) { e.dir = { x: 0, y: 0 }; return null; }
      let best = opts[0], bd = Infinity;
      for (const d of opts) {
        const dd = (x + d.x - 9) ** 2 + (y + d.y - 12) ** 2;
        if (dd < bd) { bd = dd; best = d; }
      }
      return best;
    }
    const opts = openDirs(e.x, e.y, e.dir.x || e.dir.y ? e.dir : null);
    if (!opts.length) { e.dir = { x: 0, y: 0 }; return null; }

    if (isPlayer) {
      // buffered input: a held direction (even reverse) turns at the next center
      const all = openDirs(e.x, e.y, null);
      const want = e.want;
      if (want && all.some(d => d.x === want.x && d.y === want.y)) return want;
      // otherwise keep current dir if still open, else stop at the center
      if ((e.dir.x || e.dir.y) && opts.some(d => d.x === e.dir.x && d.y === e.dir.y)) return e.dir;
      return null;
    }

    // ghosts
    const frightened = s.frightenedT > 0;
    let pool = opts;
    if (!frightened) {
      const nonRev = opts.filter(d => !(e.dir.x === -d.x && e.dir.y === -d.y));
      if (nonRev.length) pool = nonRev;
    } else {
      // frightened: may reverse, fully random
      pool = opts;
    }
    if (frightened) return pool[(Math.random() * pool.length) | 0];

    // pick dir minimizing distance to ghost's current target tile
    const tgt = ghostTarget(e, s);
    let best = pool[0], bd = Infinity;
    for (const d of pool) {
      const nx = x + d.x, ny = y + d.y;
      const dd = (nx - tgt.x) ** 2 + (ny - tgt.y) ** 2;
      if (dd < bd) { bd = dd; best = d; }
    }
    return best;
  }

  function ghostTarget(e, s) {
    const p = s.player, b = s.ghosts[0];
    const cur = D.modeSchedule[s.modeIdx] ? D.modeSchedule[s.modeIdx].mode : "chase";
    if (cur === "scatter") return e.scatter;
    switch (e.name) {
      case "Rusty": return { x: Math.floor(p.x), y: Math.floor(p.y) };
      case "Rosy": {
        const d = p.dir.x || p.dir.y ? p.dir : DIRS.left;
        return { x: Math.floor(p.x) + d.x * 4, y: Math.floor(p.y) + d.y * 4 };
      }
      case "Misty": {
        const px = Math.floor(p.x), py = Math.floor(p.y);
        const pd = p.dir.x || p.dir.y ? p.dir : DIRS.left;
        const ax = px + pd.x * 2, ay = py + pd.y * 2;
        return { x: ax * 2 - Math.floor(b.x), y: ay * 2 - Math.floor(b.y) };
      }
      case "Tango": {
        const dd = dist(e.x, e.y, p.x, p.y);
        return dd > 8 ? { x: Math.floor(p.x), y: Math.floor(p.y) } : e.scatter;
      }
      default: return e.scatter;
    }
  }

  /* move entity toward (tx,ty); on arrival at a center, call decide */
  function advance(e, s, speed, dt, isPlayer) {
    if (!e.tx && !e.ty) {
      const d0 = decideDir(e, s, isPlayer) || e.dir;
      if (d0 && (d0.x || d0.y)) setTarget(e, d0.x, d0.y);
      e.dir = d0 || e.dir;
    }
    let remaining = speed * dt;
    let guard = 0;
    while (remaining > 1e-6 && guard++ < 8) {
      if (e.tx == null) break;
      const dx = e.tx - e.x, dy = e.ty - e.y;
      const d = Math.hypot(dx, dy);
      if (d <= remaining) {
        e.x = e.tx; e.y = e.ty; remaining -= d;
        // arrived at center: choose next dir
        const nd = decideDir(e, s, isPlayer);
        e.dir = nd || { x: 0, y: 0 };
        if (nd && (nd.x || nd.y)) setTarget(e, nd.x, nd.y);
        else { e.tx = null; e.ty = null; }
      } else {
        e.x += dx / d * remaining; e.y += dy / d * remaining;
        remaining = 0;
      }
    }
  }

  function eatPellet(s) {
    const p = s.player;
    const tx = Math.floor(p.x), ty = Math.floor(p.y);
    // eat when near a tile center
    if (Math.abs(p.x - center(tx)) > 0.35 || Math.abs(p.y - center(ty)) > 0.35) return;
    if (tx < 0 || ty < 0 || tx >= W || ty >= H) return;
    if (s.pellets[ty][tx]) {
      s.pellets[ty][tx] = 0; s.pelletsLeft--;
      s.score += D.points.pellet;
    } else if (s.powers[ty][tx]) {
      s.powers[ty][tx] = 0; s.pelletsLeft--;
      s.score += D.points.power;
      s.frightenedT = D.frightenedTime; s.combo = 0;
      for (const g of s.ghosts) if (g.mode === "normal") g.mode = "frightened";
    }
  }

  function collide(s) {
    const p = s.player;
    for (const g of s.ghosts) {
      if (g.mode === "eyes") continue;
      if (dist(p.x, p.y, g.x, g.y) < 0.55) {
        if (s.frightenedT > 0 && g.mode === "frightened") {
          g.mode = "eyes"; g.eaten = true;
          s.combo++;
          s.score += D.points.ghostBase * Math.pow(2, s.combo - 1);
        } else if (g.mode === "normal") {
          return true; // player dies
        }
      }
    }
    return false;
  }

  function resetPositions(s) {
    const p = s.player;
    p.x = center(D.playerStart.x); p.y = center(D.playerStart.y);
    p.dir = { x: 0, y: 0 }; p.want = null; p.tx = null; p.ty = null;
    s.ghosts.forEach((g, i) => {
      const sp = D.ghostSpawns[i % D.ghostSpawns.length];
      g.x = center(sp.x); g.y = center(sp.y);
      g.dir = { x: 0, y: 0 }; g.tx = null; g.ty = null;
      g.mode = "normal"; g.eaten = false;
    });
    s.frightenedT = 0; s.combo = 0;
  }

  function step(s, input, dt) {
    if (s.status === "won" || s.status === "lost") return;
    s.time += dt;

    if (s.status === "dying") {
      s.deathT -= dt;
      if (s.deathT <= 0) {
        s.lives--;
        if (s.lives <= 0) { s.status = "lost"; return; }
        resetPositions(s);
        s.status = "playing";
      }
      return;
    }

    // freeze brief pause after eating power pellet? keep simple: no freeze

    // player input -> want dir
    const p = s.player;
    if (input.up) p.want = DIRS.up;
    else if (input.down) p.want = DIRS.down;
    else if (input.left) p.want = DIRS.left;
    else if (input.right) p.want = DIRS.right;

    const speedMul = s.frightenedT > 0 ? (1 + D.speeds.playerFrightBoost) : 1;
    advance(p, s, D.speeds.player * speedMul, dt, true);
    eatPellet(s);

    // ghost mode schedule
    if (s.frightenedT > 0) {
      s.frightenedT = Math.max(0, s.frightenedT - dt);
      for (const g of s.ghosts) if (g.mode === "frightened" || g.mode === "normal") {
        // normal ghosts also flee? classic: only frightened-mode ghosts are edible;
        // we set all to frightened on power pellet, eyes unaffected
      }
      for (const g of s.ghosts) if (g.eaten) g.mode = "eyes";
    } else {
      const sched = D.modeSchedule[s.modeIdx];
      if (sched) {
        s.modeT -= dt;
        if (s.modeT <= 0) {
          s.modeIdx = Math.min(s.modeIdx + 1, D.modeSchedule.length - 1);
          s.modeT = D.modeSchedule[s.modeIdx].t;
        }
      }
      // restore frightened ghosts to normal when timer ends
      for (const g of s.ghosts) if (g.mode === "frightened") g.mode = "normal";
    }

    for (const g of s.ghosts) {
      if (g.mode === "eyes") {
        if (dist(g.x, g.y, 9.5, 12.5) < 0.55) {
          g.mode = "normal"; g.eaten = false;
          g.x = 9.5; g.y = 12.5; g.dir = { x: 0, y: 0 }; g.tx = null; g.ty = null;
        } else {
          advance(g, s, D.speeds.ghostEyes, dt, false);
        }
        continue;
      }
      const sp = g.mode === "frightened" ? D.speeds.ghostFright : D.speeds.ghost;
      advance(g, s, sp, dt, false);
    }

    if (collide(s)) {
      s.status = "dying"; s.deathT = D.deathFreeze;
      s.frightenedT = 0;
    }

    if (s.pelletsLeft <= 0) s.status = "won";
  }

  const API = { createGame, step, wall };
  root.GF_SIM = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})(typeof window !== "undefined" ? window : globalThis);

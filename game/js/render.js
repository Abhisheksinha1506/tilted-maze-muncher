/* render.js — isometric canvas renderer: a candy-lit hedge of stone under a night sky. */
(function (root) {
  "use strict";

  const TW = 34, TH = 19, WALLH = 6;    // tile width/height, wall height
  const VW = 740, VH = 480;             // stage that always fits inside the window
  const INK = "#140a2c";
  const D = root.GF_DATA, W = D ? D.cols : 0, H = D ? D.rows : 0;
  const iso = (x, y) => ({ x: (x - y) * TW / 2, y: (x + y) * TH / 2 });
  const open = (x, y) => x >= 0 && y >= 0 && x < W && y < H && D.maze[y][x] !== "#";
  let prev = null, demo = null, demoWant = {}, demoT = 0, shake = 0;

  // ---------- board ----------
  function sky(g, w, h) {
    g.fillStyle = FX.fade(g, 0, 0, 0, h, ["#1a1048", "#40217c", "#7a2f86"]); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 170; i++) { g.globalAlpha = 0.2 + FX.rnd(i) * 0.7; FX.disc(g, FX.rnd(i + 3) * w, FX.rnd(i + 60) * h, 0.5 + FX.rnd(i + 8) * 1.3); g.fillStyle = i % 5 ? "#fff" : "#8af0ff"; g.fill(); }
    g.globalAlpha = 1; const x = w * 0.87, y = h * 0.2; FX.glow(g, x, y, 130, "#ffb8e8", 0.7); FX.disc(g, x, y, 34); g.fillStyle = "#ffe4f0"; g.fill(); g.fillStyle = "rgba(200,110,180,.3)"; for (const [a, b, r] of [[-12, -8, 8], [10, 6, 10], [-6, 15, 5], [13, -14, 4]]) { FX.disc(g, x + a, y + b, r); g.fill(); }
    for (let i = 0; i < 9; i++) { g.fillStyle = "rgba(255,170,230,.07)"; FX.disc(g, FX.rnd(i + 20) * w, h * (0.6 + FX.rnd(i) * 0.4), 150, 34); g.fill(); }
  }
  function base(g) { // floating slab with checkered floor; origin at the top corner of the maze
    const a = iso(0, 0), b = iso(W, 0), c = iso(W, H), d = iso(0, H), drop = 30; FX.glow(g, 0, 190, 420, "#8a5aff", 0.45);
    FX.poly(g, [d.x - 12, d.y, c.x, c.y + 8, c.x, c.y + drop + 14, d.x - 12, d.y + drop]); FX.ink(g, FX.fade(g, 0, d.y, 0, c.y + drop, ["#5a3aa8", "#2c1a68"]), 2.5, INK); FX.poly(g, [b.x + 12, b.y, c.x, c.y + 8, c.x, c.y + drop + 14, b.x + 12, b.y + drop]); FX.ink(g, FX.fade(g, 0, b.y, 0, c.y + drop, ["#42288c", "#1e1250"]), 2.5, INK);
    g.strokeStyle = "#ff7ad0"; g.lineWidth = 2.4; FX.poly(g, [d.x - 12, d.y + 14, c.x, c.y + 23, b.x + 12, b.y + 14], false); g.stroke(); FX.poly(g, [a.x, a.y - 8, b.x + 12, b.y, c.x, c.y + 8, d.x - 12, d.y]); FX.ink(g, "#6a48c0", 2.5, INK);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = iso(x + 0.5, y + 0.5); FX.poly(g, [p.x, p.y - TH / 2, p.x + TW / 2, p.y, p.x, p.y + TH / 2, p.x - TW / 2, p.y]); g.fillStyle = (x + y) % 2 ? "#2a1c62" : "#312170"; g.fill(); if (!open(x, y)) continue; g.fillStyle = "rgba(0,0,0,.28)"; if (!open(x - 1, y)) { FX.poly(g, [p.x, p.y - TH / 2, p.x - TW / 2, p.y, p.x - TW / 2 + 6, p.y + 3, p.x + 6, p.y - TH / 2 + 3]); g.fill(); } if (!open(x, y - 1)) { FX.poly(g, [p.x, p.y - TH / 2, p.x + TW / 2, p.y, p.x + TW / 2 - 6, p.y + 3, p.x - 6, p.y - TH / 2 + 3]); g.fill(); } }
  }
  function wall(ctx, x, y, hue) {
    const p = iso(x + 0.5, y + 0.5), w = TW / 2, h = TH / 2, t = p.y - WALLH; const L = open(x, y + 1) || y === H - 1, R = open(x + 1, y) || x === W - 1;
    if (L) { FX.poly(ctx, [p.x - w, p.y, p.x, p.y + h, p.x, t + h, p.x - w, t]); ctx.fillStyle = hue[1]; ctx.fill(); } if (R) { FX.poly(ctx, [p.x + w, p.y, p.x, p.y + h, p.x, t + h, p.x + w, t]); ctx.fillStyle = hue[2]; ctx.fill(); }
    FX.poly(ctx, [p.x, t - h - 0.4, p.x + w + 0.6, t, p.x, t + h + 0.4, p.x - w - 0.6, t]); ctx.fillStyle = hue[0]; ctx.fill(); ctx.lineCap = "round"; const edge = (a, b, c, d, col, q) => { ctx.strokeStyle = col; ctx.lineWidth = q; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); };
    if (L) { edge(p.x - w, p.y, p.x, p.y + h, INK, 1.4); edge(p.x - w, t, p.x, t + h, "#fff", 1.8); } if (R) { edge(p.x + w, p.y, p.x, p.y + h, INK, 1.4); edge(p.x + w, t, p.x, t + h, hue[3], 1.8); } if (open(x - 1, y) || x === 0) edge(p.x, t - h, p.x - w, t, hue[3], 1.5); if (open(x, y - 1) || y === 0) edge(p.x, t - h, p.x + w, t, hue[3], 1.5);
  }

  // ---------- pieces ----------
  function pill(ctx, x, y, t) { const b = Math.sin(t * 3 + x * 0.1) * 0.8; FX.disc(ctx, x, y + 1.5, 2.8, 1.4); ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.fill(); FX.disc(ctx, x, y - 4 + b, 3.1); ctx.fillStyle = "#ffd98a"; ctx.fill(); FX.disc(ctx, x - 0.8, y - 4.9 + b, 1.1); ctx.fillStyle = "#fff"; ctx.fill(); }
  function power(ctx, x, y, t) { const r = 8.4 + Math.sin(t * 6) * 0.9; FX.glow(ctx, x, y - 8, 30, "#ff8ae0", 0.9); FX.shadow(ctx, x, y + 2, 8, 3.5); ctx.save(); ctx.translate(x, y - 8 + Math.sin(t * 3) * 1.5); ctx.rotate(t * 0.8); const p = []; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, q = i % 2 ? r * 0.68 : r; p.push(Math.cos(a) * q, Math.sin(a) * q); } FX.poly(ctx, p); FX.ink(ctx, "#ff5ac8", 1.8, INK); FX.disc(ctx, 0, 0, r * 0.42); ctx.fillStyle = "#fff0b0"; ctx.fill(); ctx.restore(); }
  /** The muncher: a round fuzzy creature with one antenna. `bite` 0 to 1 opens the mouth. */
  function muncher(ctx, t, o) { // o: side, back, bite, run, power
    const s = o.run ? Math.sin(t * 18) : 0; FX.shadow(ctx, 0, 2, 13, 5.5, 0.5); if (o.power) FX.glow(ctx, 0, -12, 34, "#ff8ae0", 0.8); ctx.save(); ctx.translate(0, -Math.abs(s) * 2); ctx.scale(o.side, 1); for (const d of [-1, 1]) { FX.disc(ctx, d * 5 + s * d * 2.5, 1 + Math.abs(s) * 2 - Math.max(0, s * d) * 3, 4.6, 3); FX.ink(ctx, "#ff5a5a", 1.6, INK); }
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-2, -23); ctx.quadraticCurveTo(-4, -30, -9 - s * 2, -32); ctx.stroke(); FX.disc(ctx, -9 - s * 2, -32, 3); FX.ink(ctx, "#8affc8", 1.5, INK); FX.disc(ctx, 0, -12, 12.4, 12); FX.ink(ctx, FX.fade(ctx, -6, -24, 6, 0, ["#ffd27a", "#ff9a2a", "#f0702a"]), 2.2, INK);
    if (!o.back) { const g = 2 + o.bite * 7; ctx.beginPath(); ctx.ellipse(5.5, -8, 6.6, g, 0, 0, FX.TAU); FX.ink(ctx, "#6a1030", 1.7, INK); ctx.save(); ctx.clip(); ctx.fillStyle = "#fff"; for (const d of [1.5, 5.5, 9.5]) { FX.poly(ctx, [d - 2.2, -8 - g, d + 2.2, -8 - g, d, -8 - g + 3.6]); ctx.fill(); } FX.disc(ctx, 5, -8 + g, 4.4, 2.4); ctx.fillStyle = "#ff7a9a"; ctx.fill(); ctx.restore(); for (const [x, r] of [[1, 3.6], [8, 3.3]]) { FX.disc(ctx, x, -18.5, r, r * 1.1); FX.ink(ctx, "#fff", 1.3, INK); FX.disc(ctx, x + 1, -18.2, 1.7); ctx.fillStyle = INK; ctx.fill(); } } else { ctx.fillStyle = "rgba(255,255,255,.3)"; FX.disc(ctx, -4, -17, 3.4, 2.2); ctx.fill(); } ctx.restore();
  }
  function spook(ctx, e, t, fright, ending) {
    const eyes = e.mode === "eyes", look = e.dir.x || e.dir.y ? { x: (e.dir.x - e.dir.y), y: (e.dir.x + e.dir.y) / 2 } : { x: 0, y: 0.6 }, bob = Math.sin(t * 5 + (e.bob || 0)) * 1.6, flash = ending && Math.floor(t * 7) % 2; FX.shadow(ctx, 0, 2, 11, 4.6, 0.45); ctx.translate(0, -12 + bob);
    if (!eyes) { const c = fright ? (flash ? "#ffffff" : "#4a7aff") : e.color; FX.glow(ctx, 0, 0, 27, c, 0.6); ctx.beginPath(); ctx.moveTo(-11, 8); ctx.bezierCurveTo(-13, -10, -8, -14, -4, -15); ctx.quadraticCurveTo(-1, -17, 3 + Math.sin(t * 6) * 2, -24); ctx.quadraticCurveTo(4, -17, 7, -13); ctx.bezierCurveTo(12, -8, 12, 2, 11, 8); for (let i = 0; i < 4; i++) { const x = 11 - i * 5.5; ctx.quadraticCurveTo(x - 1.2, 13 + Math.sin(t * 9 + i) * 1.8, x - 2.8, 8.5); ctx.quadraticCurveTo(x - 4, 6, x - 5.5, 8); } ctx.closePath(); FX.ink(ctx, c, 2.1, INK); ctx.save(); ctx.clip(); FX.disc(ctx, -5, -9, 5, 7); ctx.fillStyle = "rgba(255,255,255,.4)"; ctx.fill(); ctx.fillStyle = "rgba(30,0,70,.2)"; ctx.fillRect(4, -26, 12, 42); ctx.restore(); }
    if (fright && !eyes) { const k = flash ? "#e83a5a" : "#fff"; for (const d of [-4, 4]) { FX.disc(ctx, d, -4, 1.8, 2.4); ctx.fillStyle = k; ctx.fill(); } ctx.strokeStyle = k; ctx.lineWidth = 1.7; ctx.beginPath(); for (let i = 0; i < 6; i++) ctx.lineTo(-6 + i * 2.4, 3 + (i % 2 ? -1.6 : 1)); ctx.stroke(); return; } for (const d of [-4, 4]) { FX.disc(ctx, d + look.x, -4 + look.y, 3.5, 4.2); FX.ink(ctx, "#fff", 1.3, INK); FX.disc(ctx, d + look.x * 2.3, -3.6 + look.y * 2.6, 1.9); ctx.fillStyle = INK; ctx.fill(); }
  }

  // ---------- frame ----------
  const spot = e => { const p = iso(e.x, e.y); return [p.x, p.y]; };
  function react(s) {
    if (!prev || prev.s !== s) { prev = { s, left: s.pelletsLeft, modes: s.ghosts.map(g => g.mode), status: s.status, fright: s.frightenedT, side: 1, back: false }; FX.clear(); shake = 0; } const [x, y] = spot(s.player);
    if (s.pelletsLeft < prev.left) FX.burst(4, 60, { kind: "spark", x, y: y - 8, life: 0.25, size: 2, color: "#ffe0a0" }); if (s.frightenedT > prev.fright + 1) { FX.emit({ kind: "ring", x, y: y - 8, life: 0.6, size: 10, grow: 260, color: "#ff8ae0" }); FX.burst(18, 160, { kind: "spark", x, y: y - 8, life: 0.5, size: 3, color: "#ffb0ec" }); }
    s.ghosts.forEach((g, i) => { if (g.mode === "eyes" && prev.modes[i] !== "eyes") { const q = spot(g); FX.burst(14, 130, { kind: "chunk", x: q[0], y: q[1] - 10, life: 0.5, size: 3, color: "#6a9aff", g: 160 }); FX.emit({ kind: "text", str: "+" + D.points.ghostBase * Math.pow(2, Math.max(0, s.combo - 1)), x: q[0], y: q[1] - 26, vx: 0, vy: -26, life: 1.1, size: 17, color: "#8affe0" }); } prev.modes[i] = g.mode; });
    if (s.status === "dying" && prev.status !== "dying") { shake = 10; FX.burst(22, 150, { kind: "chunk", x, y: y - 10, life: 0.9, size: 3.6, color: "#ff9a2a", g: 180 }); FX.emit({ kind: "ring", x, y: y - 8, life: 0.5, size: 8, grow: 160, color: "#fff" }); } prev.left = s.pelletsLeft; prev.fright = s.frightenedT; prev.status = s.status; shake = Math.max(0, shake - FX.view.dt * 18);
  }
  function attract(dt) { // the title screen shows the maze playing itself
    const SIM = root.GF_SIM; if (!demo || demo.status === "won" || demo.status === "lost") demo = SIM.createGame(); demoT -= dt; if (demoT <= 0) { demoT = 0.3 + Math.random() * 0.5; demoWant = { [["up", "down", "left", "right"][Math.floor(Math.random() * 4)]]: true }; } SIM.step(demo, demoWant, Math.min(dt, 0.03)); return demo;
  }

  /** Draws the maze. Without a running game (`s` null) it animates a demo behind the title. */
  function render(ctx, s) {
    const v = FX.begin(ctx, VW, VH), t = v.t; if (!s) s = attract(v.dt); react(s); ctx.drawImage(FX.layer("sky", v.w, v.h, sky), v.x, v.y, v.w, v.h); const fright = s.frightenedT > 0, hue = fright ? ["#8a6af4", "#5a3ad0", "#3c2498", "#c8b4ff"] : ["#2fb8c8", "#1c8098", "#125a78", "#8af4f0"];
    ctx.save(); ctx.translate(VW / 2 - (W - H) * TW / 4 + (v.calm ? 0 : (Math.random() - 0.5) * shake), 50 + (v.calm ? 0 : (Math.random() - 0.5) * shake)); ctx.drawImage(FX.layer("base", 760, 490, g => { g.translate(380, 30); base(g); }, Math.min(v.k, 3)), -380, -30, 760, 490);
    const rows = Array.from({ length: W + H }, () => []), add = (d, f) => rows[FX.clamp(Math.floor(d), 0, W + H - 1)].push([d, f]), p = s.player, d = p.dir; if (d.x || d.y) { prev.side = d.x - d.y >= 0 ? 1 : -1; prev.back = d.x + d.y < 0; }
    if (s.status !== "dying") add(p.x + p.y - 1, () => { const [x, y] = spot(p); ctx.save(); ctx.translate(x, y); muncher(ctx, t, { side: prev.side, back: prev.back, run: !!(d.x || d.y), bite: 0.5 + Math.sin(t * 16) * 0.5, power: fright }); ctx.restore(); }); for (const g of s.ghosts) add(g.x + g.y - 1, () => { const [x, y] = spot(g); ctx.save(); ctx.translate(x, y); spook(ctx, g, t, fright, s.frightenedT < 1.8); ctx.restore(); });
    for (let k = 0; k < W + H; k++) { for (let x = Math.max(0, k - H + 1); x <= Math.min(W - 1, k); x++) { const y = k - x; if (!open(x, y)) { wall(ctx, x, y, hue); continue; } const q = iso(x + 0.5, y + 0.5); if (s.powers[y][x]) power(ctx, q.x, q.y, t); else if (s.pellets[y][x]) pill(ctx, q.x, q.y, t); } rows[k].sort((a, b) => a[0] - b[0]).forEach(r => r[1]()); }
    FX.particles(ctx); ctx.restore(); FX.vignette(ctx, 0.5, "#0c0424");
  }

  root.GF_RENDER = { render };
  if (typeof module !== "undefined" && module.exports) module.exports = root.GF_RENDER;
})(typeof window !== "undefined" ? window : globalThis);

/* render.js — isometric Canvas renderer for the maze-chase sim.
   Neon maze: glowing wall edges, starfield floor, chomping hero,
   expressive ghosts (frightened/eyes modes), particle crumbs. */
(function (root) {
  "use strict";

  const TW = 34, TH = 17, WALLH = 26;
  const FX = (typeof window !== "undefined" ? window.FX : require("./fx.js"));

  function iso(x, y) { return { x: (x - y) * TW / 2, y: (x + y) * TH / 2 }; }

  // renderer-side particles
  let crumbs = [], lastPellets = -1, lastFrame = 0;

  function render(ctx, s, view, t) {
    const D = root.GF_DATA, C = D.colors;
    const dt = Math.min(0.05, Math.max(0.001, t - lastFrame || 0.016));
    lastFrame = t;
    const W = D.cols, H = D.rows;

    const maxX = (W + H) * TW / 2, maxY = (W + H) * TH / 2 + WALLH;
    const scale = Math.min(view.w / maxX, view.h / maxY) * 0.96;
    const ox = view.w / 2 - ((W - H) * TW / 4) * scale;
    const oy = view.h / 2 - (W + H) * TH / 4 * scale - WALLH * scale / 2;

    // step crumbs
    for (const c of crumbs) { c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 140 * dt; c.life -= dt; }
    crumbs = crumbs.filter(c => c.life > 0);

    // crumb burst when pellets get eaten
    if (lastPellets >= 0 && s.pelletsLeft < lastPellets) {
      const p = iso(s.player.x, s.player.y);
      for (let i = 0; i < 4; i++) {
        crumbs.push({ x: p.x + (Math.random() - 0.5) * 10, y: p.y - 4, vx: (Math.random() - 0.5) * 50, vy: -15 - Math.random() * 25, life: 0.35, max: 0.35, color: s.powers ? "#ffe9c4" : "#ffd9a0" });
      }
    }
    lastPellets = s.pelletsLeft;

    // ---- backdrop ----
    const bg = ctx.createRadialGradient(view.w / 2, view.h / 2, 60, view.w / 2, view.h / 2, view.w * 0.7);
    bg.addColorStop(0, "#0a1226"); bg.addColorStop(0.6, "#050a16"); bg.addColorStop(1, "#02040c");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, view.w, view.h);
    // faint star specks
    ctx.fillStyle = "rgba(140,180,255,0.12)";
    for (let i = 0; i < 60; i++) {
      const sx = (i * 197) % view.w, sy = (i * 131) % view.h;
      ctx.fillRect(sx, sy, 1.5, 1.5);
    }

    ctx.save();
    ctx.translate(ox, oy); ctx.scale(scale, scale);

    const items = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = D.maze[y][x];
      const p = iso(x + 0.5, y + 0.5);
      if (c === "#") items.push({ d: x + y, kind: "wall", px: p.x, py: p.y, x, y });
      else if (s.pellets[y][x] || s.powers[y][x]) {
        items.push({ d: x + y + 0.01, kind: "pel", px: p.x, py: p.y, x, y, power: !!s.powers[y][x] });
      }
    }
    items.push({ d: s.player.x + s.player.y, kind: "player", e: s.player });
    for (const g of s.ghosts) items.push({ d: g.x + g.y + 0.02, kind: "ghost", e: g });
    items.sort((a, b) => a.d - b.d);

    const diamond = (cx, cy, h, fill, stroke) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(cx, cy - TH / 2 - (h || 0));
      ctx.lineTo(cx + TW / 2, cy - (h || 0));
      ctx.lineTo(cx, cy + TH / 2 - (h || 0));
      ctx.lineTo(cx - TW / 2, cy - (h || 0));
      ctx.closePath(); ctx.fill();
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.stroke(); }
    };

    for (const it of items) {
      if (it.kind === "wall") {
        const { px, py } = it;
        const jitter = ((it.x * 31 + it.y * 17) % 7) * 0.008 - 0.024;
        // left face (cool shadow)
        ctx.fillStyle = C.wallL;
        ctx.beginPath();
        ctx.moveTo(px - TW / 2, py); ctx.lineTo(px, py + TH / 2);
        ctx.lineTo(px, py + TH / 2 - WALLH); ctx.lineTo(px - TW / 2, py - WALLH);
        ctx.closePath(); ctx.fill();
        // right face
        ctx.fillStyle = C.wallR;
        ctx.beginPath();
        ctx.moveTo(px + TW / 2, py); ctx.lineTo(px, py + TH / 2);
        ctx.lineTo(px, py + TH / 2 - WALLH); ctx.lineTo(px + TW / 2, py - WALLH);
        ctx.closePath(); ctx.fill();
        // top with slight per-tile variation
        const g = ctx.createLinearGradient(px, py - WALLH - TH / 2, px, py - WALLH + TH / 2);
        g.addColorStop(0, FX.shade(C.wallTop, 0.12 + jitter));
        g.addColorStop(1, FX.shade(C.wallTop, -0.1 + jitter));
        diamond(px, py, WALLH, g, "rgba(90,160,255,0.35)");
        // neon edge highlight on top-left rim
        ctx.strokeStyle = "rgba(120,200,255,0.5)"; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px - TW / 2 + 2, py - WALLH + 1);
        ctx.lineTo(px, py - WALLH - TH / 2 + 3);
        ctx.lineTo(px + 2, py - WALLH + 1);
        ctx.stroke();
      } else if (it.kind === "pel") {
        const bob = Math.sin(t * 3 + it.x * 1.7 + it.y) * 1.2;
        if (it.power) {
          const r = 5.5 + Math.sin(t * 6 + it.x) * 1.4;
          FX.glow(ctx, it.px, it.py - 3 + bob, r + 8, "#ffe9c4", 0.7);
          ctx.fillStyle = C.power;
          ctx.beginPath(); ctx.arc(it.px, it.py - 3 + bob, r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "rgba(255,233,196,0.5)"; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(it.px, it.py - 3 + bob, r + 4, 0, Math.PI * 2); ctx.stroke();
        } else {
          ctx.fillStyle = C.pellet;
          ctx.beginPath(); ctx.arc(it.px, it.py - 2 + bob, 2.4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.7)";
          ctx.beginPath(); ctx.arc(it.px - 0.7, it.py - 3.2 + bob, 0.9, 0, Math.PI * 2); ctx.fill();
        }
      } else if (it.kind === "player") {
        const e = it.e, p = iso(e.x, e.y);
        const ang = Math.atan2(e.dir.y, e.dir.x);
        const moving = Math.hypot(e.vx || 0, e.vy || 0) > 0.1;
        // chomping mouth animation
        const mouth = 0.25 + Math.abs(Math.sin(t * (moving ? 14 : 5))) * 0.35;
        ctx.save(); ctx.translate(p.x, p.y - 6);
        // shadow
        ctx.fillStyle = "rgba(0,0,0,.45)";
        ctx.beginPath(); ctx.ellipse(2, 5, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.rotate(ang);
        FX.glow(ctx, 0, 0, 14, C.player, 0.5);
        ctx.fillStyle = C.player;
        ctx.shadowColor = C.player; ctx.shadowBlur = 12;
        ctx.beginPath();
        // pac wedge with animated mouth
        ctx.moveTo(11, 0);
        ctx.arc(0, 0, 10.5, mouth, Math.PI * 2 - mouth);
        ctx.closePath(); ctx.fill();
        ctx.shadowBlur = 0;
        // eye
        ctx.fillStyle = "#0a0a14";
        ctx.beginPath(); ctx.arc(4, -3.5, 2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (it.kind === "ghost") {
        const e = it.e, p = iso(e.x, e.y);
        const fright = s.frightenedT > 0 && e.mode !== "eyes";
        const bobY = Math.sin(t * 5 + (e.bob || 0)) * 1.6;
        ctx.save(); ctx.translate(p.x, p.y - 8 + bobY);
        // shadow
        ctx.fillStyle = "rgba(0,0,0,.45)";
        ctx.beginPath(); ctx.ellipse(2, 7, 9, 4, 0, 0, Math.PI * 2); ctx.fill();

        if (e.mode === "eyes") {
          // floating eyes only
          ctx.fillStyle = "#fff";
          ctx.beginPath(); ctx.ellipse(-3, -4, 2.8, 3.6, 0, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(3, -4, 2.8, 3.6, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#20304a";
          const lk = e.dir || { x: 0, y: 1 };
          ctx.beginPath(); ctx.arc(-3 + lk.x * 1.6, -4 + lk.y * 1.6, 1.4, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(3 + lk.x * 1.6, -4 + lk.y * 1.6, 1.4, 0, Math.PI * 2); ctx.fill();
        } else {
          const col = fright ? C.fright : e.color;
          const flash = fright && s.frightenedT < 2 && Math.floor(t * 8) % 2 === 0;
          const body = flash ? "#fff" : col;
          FX.glow(ctx, 0, -3, 12, body, fright ? 0.35 : 0.5);
          ctx.fillStyle = body;
          ctx.beginPath();
          // dome head
          ctx.arc(0, -4, 8, Math.PI, 0);
          // wavy skirt
          ctx.lineTo(8, 4);
          for (let i = 0; i < 4; i++) {
            const x0 = 8 - i * 4;
            ctx.quadraticCurveTo(x0 - 2, i % 2 ? 2 : 6, x0 - 4, i % 2 ? 4 : 2);
          }
          ctx.closePath(); ctx.fill();
          // shading
          ctx.fillStyle = "rgba(0,0,0,0.18)";
          ctx.beginPath(); ctx.arc(0, -4, 8, Math.PI * 0.15, Math.PI * 0.85); ctx.fill();
          if (fright) {
            // scared face: wavy mouth + tiny eyes
            ctx.strokeStyle = "#ffd9a0"; ctx.lineWidth = 1.6;
            ctx.beginPath();
            for (let i = 0; i <= 6; i++) {
              const mx = -6 + i * 2;
              const my = 0 + Math.sin(i * 2.4 + t * 10) * 1.6;
              i ? ctx.lineTo(mx, my) : ctx.moveTo(mx, my);
            }
            ctx.stroke();
            ctx.fillStyle = "#ffd9a0";
            ctx.beginPath(); ctx.arc(-3, -6, 1.3, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(3, -6, 1.3, 0, Math.PI * 2); ctx.fill();
          } else {
            // eyes look toward dir
            const lk = e.dir || { x: 0, y: 1 };
            ctx.fillStyle = "#fff";
            ctx.beginPath(); ctx.ellipse(-3, -5.5, 2.4, 3, 0, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(3, -5.5, 2.4, 3, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#20304a";
            ctx.beginPath(); ctx.arc(-3 + lk.x * 1.3, -5.5 + lk.y * 1.3, 1.3, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(3 + lk.x * 1.3, -5.5 + lk.y * 1.3, 1.3, 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.restore();
      }
    }
    ctx.restore();

    // crumbs (screen space approx — they're in iso coords, draw inside transform already? they're world coords; redraw under transform is complex, draw as overlay scaled)
    // draw crumbs within same transform for correctness
    ctx.save();
    ctx.translate(ox, oy); ctx.scale(scale, scale);
    for (const c of crumbs) {
      ctx.globalAlpha = Math.max(0, c.life / c.max);
      ctx.fillStyle = c.color;
      ctx.beginPath(); ctx.arc(c.x, c.y, 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    FX.vignette(ctx, view.w, view.h, 0.4);
  }

  root.GF_RENDER = { render };
  if (typeof module !== "undefined" && module.exports) module.exports = root.GF_RENDER;
})(typeof window !== "undefined" ? window : globalThis);

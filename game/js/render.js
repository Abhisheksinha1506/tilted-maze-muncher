/* render.js — isometric Canvas renderer for the maze-chase sim. */
(function (root) {
  "use strict";

  const TW = 34, TH = 17, WALLH = 22;   // tile width/height, wall extrusion

  function iso(x, y) { return { x: (x - y) * TW / 2, y: (x + y) * TH / 2 }; }

  function render(ctx, s, view, t) {
    const D = root.GF_DATA, C = D.colors;
    const W = D.cols, H = D.rows;
    // fit maze into view
    const maxX = (W + H) * TW / 2, maxY = (W + H) * TH / 2 + WALLH;
    const scale = Math.min(view.w / maxX, view.h / maxY) * 0.96;
    const ox = view.w / 2 - ((W - H) * TW / 4) * scale;
    const oy = view.h / 2 - (W + H) * TH / 4 * scale - WALLH * scale / 2;

    ctx.fillStyle = C.floor;
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.save();
    ctx.translate(ox, oy); ctx.scale(scale, scale);

    const P = (x, y, h) => { const p = iso(x, y); return [p.x, p.y - (h || 0)]; };
    const diamond = (cx, cy, h, fill) => {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(cx, cy - TH / 2 - (h || 0));
      ctx.lineTo(cx + TW / 2, cy - (h || 0));
      ctx.lineTo(cx, cy + TH / 2 - (h || 0));
      ctx.lineTo(cx - TW / 2, cy - (h || 0));
      ctx.closePath(); ctx.fill();
    };

    // draw list: walls + floor decor + pellets + entities, depth-sorted
    const items = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = D.maze[y][x];
      const p = iso(x + 0.5, y + 0.5);
      if (c === "#") {
        items.push({ d: x + y, kind: "wall", x, y, px: p.x, py: p.y });
      } else {
        if (s.pellets[y][x] || s.powers[y][x]) {
          items.push({ d: x + y + 0.01, kind: "pel", x, y, px: p.x, py: p.y, power: !!s.powers[y][x] });
        }
      }
    }
    items.push({ d: s.player.x + s.player.y, kind: "player", e: s.player });
    for (const g of s.ghosts) items.push({ d: g.x + g.y + 0.02, kind: "ghost", e: g });
    items.sort((a, b) => a.d - b.d);

    for (const it of items) {
      if (it.kind === "wall") {
        const { px, py } = it;
        // left face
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
        // top
        diamond(px, py, WALLH, C.wallTop);
      } else if (it.kind === "pel") {
        const r = it.power ? 5 + Math.sin(t * 6 + it.x) * 1.2 : 2.6;
        ctx.fillStyle = it.power ? C.power : C.pellet;
        ctx.beginPath(); ctx.arc(it.px, it.py - 2, Math.max(1.5, r), 0, Math.PI * 2); ctx.fill();
        if (it.power) { ctx.strokeStyle = C.power; ctx.globalAlpha = 0.4; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(it.px, it.py - 2, r + 4, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1; }
      } else if (it.kind === "player") {
        const e = it.e, p = iso(e.x, e.y);
        const ang = Math.atan2(e.dir.y, e.dir.x);
        ctx.save(); ctx.translate(p.x, p.y - 6);
        ctx.fillStyle = "rgba(0,0,0,.4)";
        ctx.beginPath(); ctx.ellipse(2, 4, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.rotate(ang);
        ctx.fillStyle = C.player;
        ctx.shadowColor = C.player; ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(10, 0); ctx.lineTo(-7, 7); ctx.lineTo(-4, 0); ctx.lineTo(-7, -7);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (it.kind === "ghost") {
        const e = it.e, p = iso(e.x, e.y);
        const fright = s.frightenedT > 0 && e.mode !== "eyes";
        const col = e.mode === "eyes" ? null : (fright ? C.fright : e.color);
        ctx.save(); ctx.translate(p.x, p.y - 8 + Math.sin(t * 5 + (e.bob || 0)) * 1.5);
        ctx.fillStyle = "rgba(0,0,0,.4)";
        ctx.beginPath(); ctx.ellipse(2, 6, 9, 4, 0, 0, Math.PI * 2); ctx.fill();
        if (col) {
          ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(0, -4, 8, Math.PI, 0);
          ctx.lineTo(8, 4);
          for (let i = 0; i < 4; i++) ctx.lineTo(8 - (i * 2 + 1) * 2, i % 2 ? 1 : 4);
          ctx.closePath(); ctx.fill();
          // eyes
          ctx.fillStyle = "#fff";
          ctx.beginPath(); ctx.arc(-3, -5, 2.4, 0, Math.PI * 2); ctx.arc(3, -5, 2.4, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#20304a";
          const look = e.dir.x || e.dir.y ? e.dir : { x: 0, y: 1 };
          ctx.beginPath(); ctx.arc(-3 + look.x * 1.4, -5 + look.y * 1.4, 1.2, 0, Math.PI * 2); ctx.arc(3 + look.x * 1.4, -5 + look.y * 1.4, 1.2, 0, Math.PI * 2); ctx.fill();
        } else {
          // eyes only (returning ghost)
          ctx.fillStyle = "#fff";
          ctx.beginPath(); ctx.arc(-3, -4, 2.6, 0, Math.PI * 2); ctx.arc(3, -4, 2.6, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#20304a";
          ctx.beginPath(); ctx.arc(-3, -4, 1.3, 0, Math.PI * 2); ctx.arc(3, -4, 1.3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }
    ctx.restore();
  }

  root.GF_RENDER = { render };
  if (typeof module !== "undefined" && module.exports) module.exports = root.GF_RENDER;
})(typeof window !== "undefined" ? window : globalThis);

(function (root) {
  "use strict";

  const D = root.GF_DATA;
  const SIM = root.GF_SIM;
  const REN = root.GF_RENDER;
  const $ = (id) => (typeof document !== "undefined" ? document.getElementById(id) : null);
  const hasDOM = () => typeof document !== "undefined" && !!$("hud");

  const keys = {};
  let s = null, screen = "title", muted = false, best = 0;
  try { best = parseInt((typeof localStorage !== "undefined" ? localStorage.getItem("gf3dpac-best") : "") || "0", 10) || 0; } catch (e) {}

  let AC = null;
  function ac() { if (muted || typeof root.AudioContext === "undefined") return null; if (!AC) AC = new root.AudioContext(); return AC; }
  function tone(f, dur, type, vol, when) {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || "square"; o.frequency.value = f;
    g.gain.setValueAtTime(vol || 0.04, c.currentTime + (when || 0));
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + (when || 0) + dur);
    o.connect(g); g.connect(c.destination);
    o.start(c.currentTime + (when || 0)); o.stop(c.currentTime + (when || 0) + dur + 0.02);
  }
  const sfx = {
    pellet() { tone(880, 0.04, "square", 0.02); },
    power() { tone(440, 0.15, "sawtooth", 0.05); tone(660, 0.15, "sawtooth", 0.05, 0.1); tone(880, 0.2, "sawtooth", 0.05, 0.2); },
    eat()   { tone(1400, 0.12, "square", 0.06); tone(1800, 0.15, "square", 0.05, 0.08); },
    die()   { tone(600, 0.3, "sawtooth", 0.06); tone(300, 0.5, "sawtooth", 0.06, 0.25); },
    win()   { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.2, "triangle", 0.06, i * 0.13)); },
    lose()  { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.25, "sawtooth", 0.05, i * 0.18)); },
    click() { tone(600, 0.05, "square", 0.03); }
  };

  function setScreen(name) {
    screen = name;
    if (!hasDOM()) return;
    ["title", "briefing", "play", "pause", "end"].forEach(n => {
      const el = $("screen-" + n); if (el) el.style.display = n === name ? "block" : "none";
    });
    if (name === "end") {
      const win = s && s.status === "won";
      $("endTitle").textContent = win ? "LEVEL CLEAR" : "GAME OVER";
      $("endText").textContent = win
        ? "Every pill devoured. The maze falls silent — you cleared the beta's one level."
        : "The ghosts got you. Three lives, spent.";
      $("endStats").textContent = `Score ${s ? s.score : 0} · Best ${best}`;
      if (win) sfx.win(); else sfx.lose();
      if (s && s.score > best) { best = s.score; try { localStorage.setItem("gf3dpac-best", String(best)); } catch (e) {} }
    }
  }

  function newGame() { s = SIM.createGame(); setScreen("briefing"); sfx.click(); }
  function launch() { setScreen("play"); sfx.click(); }
  function pause() { if (screen === "play") { setScreen("pause"); sfx.click(); } }
  function resume() { if (screen === "pause") { setScreen("play"); sfx.click(); } }
  function toTitle() { setScreen("title"); sfx.click(); }

  const DIRKEY = { arrowup: "up", w: "up", arrowdown: "down", s: "down", arrowleft: "left", a: "left", arrowright: "right", d: "right" };

  function inputState() {
    const inp = {};
    for (const k in keys) if (keys[k] && DIRKEY[k]) inp[DIRKEY[k]] = true;
    return inp;
  }

  let last = 0, lastPellets = -1, lastScore = -1, wasFright = false;
  function frame(now) {
    if (!last) last = now;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (screen === "play" && s) {
      const sub = 1 / 120, steps = Math.max(1, Math.round(dt / sub));
      for (let i = 0; i < steps; i++) SIM.step(s, inputState(), dt / steps);
      if (s.status === "won" || s.status === "lost") setScreen("end");
      sfxWatch();
      renderHUD();
    }
    if (hasDOM() && $("scene")) drawScene();
    requestAnimationFrame(frame);
  }

  function sfxWatch() {
    if (!s) return;
    if (lastPellets >= 0 && s.pelletsLeft < lastPellets) {
      // distinguish power pellet by score jump
      if (s.score - lastScore >= D.points.power) sfx.power(); else sfx.pellet();
    }
    if (!wasFright && s.frightenedT > 0) sfx.power();
    wasFright = s.frightenedT > 0;
    if (s.status === "dying") sfx.die();
    lastPellets = s.pelletsLeft; lastScore = s.score;
  }

  function renderHUD() {
    const sc = $("scoreText"); if (sc) sc.textContent = "SCORE " + s.score;
    const lv = $("livesText"); if (lv) lv.textContent = "LIVES " + "●".repeat(Math.max(0, s.lives)) + "○".repeat(Math.max(0, D.lives - s.lives));
    const pl = $("pelletText"); if (pl) pl.textContent = s.pelletsLeft + " pills left";
    const fr = $("frightText"); if (fr) fr.textContent = s.frightenedT > 0 ? "FRIGHTENED " + s.frightenedT.toFixed(1) + "s" : "";
  }

  function drawScene() {
    const cv = $("scene"); if (!cv || !s) return;
    const ctx = cv.getContext("2d");
    const dpr = (typeof devicePixelRatio !== "undefined" ? devicePixelRatio : 1);
    const view = { w: cv.clientWidth || 960, h: cv.clientHeight || 540 };
    if (cv.width !== Math.round(view.w * dpr)) { cv.width = Math.round(view.w * dpr); cv.height = Math.round(view.h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    REN.render(ctx, s, view, performance.now() / 1000);
  }

  function init() {
    if (!hasDOM()) return;
    window.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase(); keys[k] = true;
      if (k === "escape" || k === "p") { if (screen === "play") pause(); else if (screen === "pause") resume(); }
      if (k === "m") { muted = !muted; const b = $("muteBtn"); if (b) b.textContent = muted ? "MUTED" : "SOUND"; }
    });
    window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
    $("btnNew").onclick = newGame;
    $("btnBegin").onclick = launch;
    $("btnPause").onclick = pause;
    $("btnResume").onclick = resume;
    $("btnQuitTitle").onclick = toTitle;
    $("btnAgain").onclick = () => { newGame(); };
    $("btnTitle2").onclick = toTitle;
    $("muteBtn").onclick = () => { muted = !muted; $("muteBtn").textContent = muted ? "MUTED" : "SOUND"; };
    const bt = $("bestText"); if (bt) bt.textContent = best > 0 ? "BEST " + best : "";
    setScreen("title");
    requestAnimationFrame(frame);
  }

  const GF = { newGame, launch, pause, resume, toTitle, setScreen, inputState, sfx, get s() { return s; }, screen: () => screen };
  root.GF = GF;
  if (typeof module !== "undefined" && module.exports) module.exports = GF;
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})(typeof window !== "undefined" ? window : globalThis);

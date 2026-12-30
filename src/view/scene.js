// Night over the street: darkness, lamps, wires, sparks, rain and stars.
import { W, H, GROUND, curve, winBox } from '../core/graph.js';
import { SCENES, box, dot, line } from './people.js';
import { house, roofThings, streetThings, tree, washing, pole, roofY } from './houses.js';

const TAU = Math.PI * 2;
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, k) => a + (b - a) * k;

export class Scene {
  constructor(canvas) {
    this.cv = canvas; this.c = canvas.getContext('2d'); this.sparks = []; this.flies = []; this.t = 0; this.glow = []; this.swing = []; this.stars = []; this.top = 0; this.right = 0;
    for (let i = 0; i < 230; i++) this.stars.push({ x: hash(i), y: hash(i + 500) ** 1.35, s: 0.6 + hash(i + 900) ** 4 * 2.6, p: hash(i + 77) * TAU, c: ['#fff', '#cfe0ff', '#ffe9c4'][i % 3] });
    this.g = mk(256, 256); const g = this.g.getContext('2d'); const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.62)'); r.addColorStop(0.7, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    this.w = this.g; this.warm = this.tint('#ffb14a'); this.cool = this.tint('#8fb4ff'); this.hot = this.tint('#ff6a3c');
  }

  tint(col) { const c = mk(256, 256); const g = c.getContext('2d'); g.drawImage(this.g, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, 256, 256); return c; }

  resize() {
    const r = this.cv.getBoundingClientRect(); const d = Math.min(window.devicePixelRatio || 1, 2, 2200 / Math.max(r.width, 1));
    this.cv.width = Math.max(2, Math.round(r.width * d)); this.cv.height = Math.max(2, Math.round(r.height * d)); this.dpr = d; this.cw = r.width; this.ch = r.height;
    const aw = this.cv.width * (1 - this.right); const top = this.cv.height * this.top; const ah = this.cv.height - top; const s = Math.min(aw / W, ah / H); this.s = s; this.ox = (aw - W * s) / 2; this.oy = top + (ah - H * s) * 0.62;
    this.x0 = -this.ox / s; this.x1 = (this.cv.width - this.ox) / s; this.y0 = -this.oy / s; this.y1 = (this.cv.height - this.oy) / s;
    this.k = Math.max(1, Math.min(1.9, 0.6 / (s / d))); // thicker wires and bigger boxes on small screens
    if (this.street) this.paint();
  }

  toWorld(px, py) { const r = this.cv.getBoundingClientRect(); return [((px - r.left) * this.dpr - this.ox) / this.s, ((py - r.top) * this.dpr - this.oy) / this.s]; }

  setStreet(street, index) { this.street = street; this.index = index; this.glow = street.wins.map(() => 0); this.swing = street.edges.map(() => ({ a: 0, v: 0 })); this.flow = street.edges.map(() => 0); this.sparks = []; this.paint(); }

  /** Keep a strip at the top and one at the right free for words. */
  room(top, right) { if (top === this.top && right === this.right) return; this.top = top; this.right = right; this.resize(); }

  world(c) { c.setTransform(this.s, 0, 0, this.s, this.ox, this.oy); }

  /** A sheet to paint on, used again for the next street: a day has two thousand streets, and the browser gives up big pictures late. */
  sheet(name, w, h) { const c = (this.sheets ??= {})[name] ??= mk(w, h); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); return c; }

  paint() { // everything that stands still
    const { street, x0, x1, y0, y1 } = this; const L = street.level; const w = this.cv.width; const h = this.cv.height;
    const full = this.sheet('full', w, h); let c = full.getContext('2d'); this.world(c);
    // more of the street at both ends, for wide screens
    const extra = []; for (let k = 0; k < 6; k++) { extra.push({ x: -230 - k * 244, w: 226, f: 1 + ((k + this.index) % 2), style: (k * 3 + this.index + 2) % 7, shop: k % 2 ? 'books' : undefined }); extra.push({ x: W + 14 + k * 244, w: 226, f: 1 + ((k + this.index + 1) % 2), style: (k * 5 + this.index + 4) % 7, shop: k % 2 ? 'cycle' : undefined }); }
    const all = [...extra.filter((e) => e.x + e.w > x0 && e.x < x1), ...L.houses];
    all.forEach((q, i) => roofThings(c, q, i)); all.forEach((q, i) => house(c, q, i));
    (L.trees || []).forEach((t) => tree(c, t));
    // pavement and road
    let g = c.createLinearGradient(0, GROUND, 0, GROUND + 150); g.addColorStop(0, '#8a7f8c'); g.addColorStop(0.16, '#6f6677'); g.addColorStop(0.17, '#4b4759'); g.addColorStop(1, '#353246'); c.fillStyle = g; c.fillRect(x0, GROUND, x1 - x0, y1 - GROUND + 2); for (let x = Math.floor(x0 / 74) * 74; x < x1; x += 74) { c.fillStyle = 'rgba(40,34,60,.25)'; c.fillRect(x, GROUND, 2, 22); }
    streetThings(c, this.index); this.full = full;
    const mask = this.sheet('mask', w, h); this.lightC = mask; this.light = mask.getContext('2d');
    // night version
    const dark = this.sheet('dark', w, h); c = dark.getContext('2d'); c.drawImage(full, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(17,19,58,.74)'; c.fillRect(0, 0, w, h); g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(96,120,220,.20)'); g.addColorStop(0.7, 'rgba(60,60,150,.05)'); g.addColorStop(1, 'rgba(8,8,30,.35)'); c.fillStyle = g; c.fillRect(0, 0, w, h); this.dark = dark;
    // sky with a far skyline
    const sky = this.sheet('sky', w, h); c = sky.getContext('2d'); g = c.createLinearGradient(0, 0, 0, this.oy + GROUND * this.s); g.addColorStop(0, '#080a22'); g.addColorStop(0.45, '#151a45'); g.addColorStop(0.8, '#33306b'); g.addColorStop(1, '#5a3f74'); c.fillStyle = g; c.fillRect(0, 0, w, h); this.world(c);
    for (const [base, col, k] of [[GROUND - 356, '#1d2151', 1], [GROUND - 286, '#171a42', 2]]) { c.fillStyle = col; for (let x = Math.floor(x0 / 90) * 90 - 90; x < x1; x += 90) { const n = Math.round(x / 90) * 7 + k * 31; const hh = 40 + hash(n) * 120; c.fillRect(x, base - hh, 92, 500); if (hash(n + 3) > 0.6) { c.fillRect(x + 20, base - hh - 16, 26, 18); } if (k === 1 && n % 5 === 0) { for (let q = 0; q < 6; q++) c.fillRect(x + 14 + q * 5, base - hh - 22 - q * 19, 62 - q * 10, 22); dot(c, x + 45, base - hh - 140, 5, col); } if (k === 2 && hash(n + 9) > 0.66) { line(c, [[x + 50, base - hh], [x + 58, base - hh - 92]], 5, col); for (let q = 0; q < 7; q++) { const a = Math.PI * (1 + q / 6); c.beginPath(); c.moveTo(x + 58, base - hh - 92); c.quadraticCurveTo(x + 58 + Math.cos(a) * 30, base - hh - 118 + Math.sin(a) * 14, x + 58 + Math.cos(a) * 52, base - hh - 78 + Math.sin(a) * 22); c.lineWidth = 6; c.strokeStyle = col; c.stroke(); } } } }
    this.sky = sky;
  }

  kick(edge, v) { const s = this.swing[edge]; if (s) s.v += v; }
  burst(x, y, n, col, v = 150) { for (let i = 0; i < n && this.sparks.length < 260; i++) { const a = Math.random() * TAU; const q = v * (0.3 + Math.random()); this.sparks.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 40, l: 0.25 + Math.random() * 0.4, t: 0, col }); } }

  draw(st) { // st: { dt, beat, time, hover, drag, hint, rain, dawn, hush, fade }
    const { c, street, s } = this; const { dt } = st; this.t += dt; const w = this.cv.width; const h = this.cv.height; const L = street.level; const lit = street.lit; const t = this.t;
    const n = lit.length; let sum = 0;
    for (let i = 0; i < n; i++) { const on = lit[i] && !st.dead && !(st.mute && st.mute.has(i)); this.glow[i] += ((on ? 1 : 0) - this.glow[i]) * (1 - Math.exp(-dt * (on ? 7 : 11))); sum += this.glow[i]; }
    const bright = sum / n; this.bright = bright;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.drawImage(this.sky, 0, 0);
    if (st.dawn > 0.01) { const g = c.createLinearGradient(0, 0, 0, this.oy + GROUND * s); g.addColorStop(0, '#3d5aa8'); g.addColorStop(0.5, '#c98bb0'); g.addColorStop(1, '#ffc27a'); c.globalAlpha = st.dawn; c.fillStyle = g; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
    // stars come out when the street is dark
    const sa = (st.rain ? 0.12 : 1) * mix(1, 0.3, bright) * (st.stars ?? 1); for (const q of this.stars) { const tw = 0.62 + 0.38 * Math.sin(t * 1.7 + q.p); c.globalAlpha = clamp(sa * tw * (q.s > 1.6 ? 1 : 0.75)); c.fillStyle = q.c; const r = q.s * s * 1.25 * (st.stars > 1 ? 1.25 : 1); c.fillRect(q.x * w, q.y * (this.oy + (GROUND - 286) * s), r, r); }
    if (st.stars > 1.02) this.milky(st.stars - 1);
    c.globalAlpha = 1; this.world(c);
    if (!st.rain) { const mx = mix(this.x0, this.x1, 0.87); const my = Math.max(this.y0 + 86, 92 - (this.oy / s) * 0.45); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; c.drawImage(this.cool, mx - 150, my - 150, 300, 300); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; dot(c, mx, my, 33, '#f4efe0'); dot(c, mx - 9, my - 7, 7, 'rgba(190,186,190,.5)'); dot(c, mx + 11, my + 9, 5, 'rgba(190,186,190,.45)'); dot(c, mx + 7, my - 14, 3, 'rgba(190,186,190,.45)'); }
    c.globalAlpha = 0.5; for (let i = 0; i < 5; i++) { const span = this.x1 - this.x0 + 700; const x = this.x0 - 350 + ((i * 397 + t * (5 + i * 1.6) * (st.rain ? 5 : 1)) % span); const y = this.y0 + 60 + i * 47; c.fillStyle = st.rain ? 'rgba(38,40,78,.9)' : 'rgba(64,62,124,.42)'; for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(x + k * 46, y + Math.sin(k * 1.7 + i) * 9, 58 - Math.abs(k - 2) * 12, 17 - Math.abs(k - 2) * 3, 0, 0, TAU); c.fill(); } } c.globalAlpha = 1;
    c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(this.dark, 0, 0); if (st.dawn > 0.01) { c.globalAlpha = st.dawn * 0.42; c.drawImage(this.full, 0, 0); c.globalAlpha = 1; }
    // give the colours back around every lit window
    const l = this.light; l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-over'; l.globalAlpha = 1; l.clearRect(0, 0, w, h); this.world(l);
    const pulse = st.dead ? 0 : Math.max(0, 1 - ((st.beat % 4) / 4) * 1.6) * 0.1;
    street.wins.forEach((q, i) => { const g = this.glow[i]; if (g < 0.01) return; const b = winBox(L.houses[q.h], q.f); const R = 250 + pulse * 120; l.globalAlpha = clamp(g * (0.95 + pulse)); l.drawImage(this.g, b.x + b.w / 2 - R, b.y + b.h / 2 - R * 0.84, R * 2, R * 1.8); l.globalAlpha = clamp(g * 0.55); l.drawImage(this.g, b.x + b.w / 2 - 190, GROUND - 64, 380, 190); });
    if (st.hover && !st.dead) { l.globalAlpha = 0.34; l.drawImage(this.g, st.hover[0] - 120, st.hover[1] - 120, 240, 240); }
    if (st.lamp) for (const q of st.lamp) { l.globalAlpha = clamp(q.a); l.drawImage(this.g, q.x - q.r, q.y - q.r, q.r * 2, q.r * 2); }
    l.setTransform(1, 0, 0, 1, 0, 0); l.globalAlpha = 1; l.globalCompositeOperation = 'source-in'; l.drawImage(this.full, 0, 0); c.drawImage(this.lightC, 0, 0); this.world(c);
    this.windows(st); (street.lines || []).forEach((q, k) => washing(c, q, (i) => Math.sin(t * 1.3 + i * 1.1 + k) * (1 + (st.shake?.[k] || 0) * 3))); if (street.lines.length) { c.globalAlpha = 0.34 * (1 - bright * 0.6); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    pole(c, L.src); this.halo(c, L.src[0], L.src[1] + 4, 90, 0.35 + 0.08 * Math.sin(t * 9), this.warm); this.reflect(st); this.wires(st); if (st.rain) this.wet(st.rain); this.fly(dt, st);
    c.setTransform(1, 0, 0, 1, 0, 0); if (st.flash) { c.globalAlpha = st.flash; c.fillStyle = '#dfe6ff'; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
    const v = c.createRadialGradient(w / 2, h * 0.55, Math.min(w, h) * 0.45, w / 2, h * 0.55, Math.max(w, h) * 0.75); v.addColorStop(0, 'rgba(6,6,24,0)'); v.addColorStop(1, 'rgba(6,6,24,.55)'); c.fillStyle = v; c.fillRect(0, 0, w, h);
  }

  halo(c, x, y, r, a, img) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = clamp(a); c.drawImage(img, x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }

  milky(a) { const { c } = this; const w = this.cv.width; const hh = this.oy + (GROUND - 336) * this.s; c.save(); c.globalCompositeOperation = 'lighter'; c.translate(w * 0.45, hh * 0.42); c.rotate(-0.42); for (let i = 0; i < 26; i++) { const x = (i / 25 - 0.5) * w * 1.25; c.globalAlpha = clamp(a * (0.10 + 0.05 * hash(i))); const r = hh * (0.24 + 0.1 * hash(i + 4)); c.drawImage(i % 3 ? this.cool : this.warm, x - r * 1.5, Math.sin(i * 1.3) * hh * 0.05 - r * 0.7, r * 3, r * 1.4); } for (let i = 0; i < 520; i++) { const x = (hash(i + 2000) - 0.5) * w * 1.3; const y = (hash(i + 3000) + hash(i + 4000) + hash(i + 5000) - 1.5) * hh * 0.34; c.globalAlpha = clamp(a * (0.3 + 0.6 * hash(i + 6))); const r = (0.7 + 1.5 * hash(i + 60) ** 5) * this.s * 1.3; c.fillStyle = '#eef2ff'; c.fillRect(x, y, r, r); } c.restore(); }

  windows(st) {
    const { c, street, t } = this; const L = street.level; const used = new Set();
    street.wins.forEach((q, i) => {
      const b = winBox(L.houses[q.h], q.f); const g = this.glow[i]; used.add(`${q.h}:${q.f}`); c.save(); c.beginPath(); c.rect(b.x, b.y, b.w, b.h); c.clip();
      const wall = c.createLinearGradient(0, b.y, 0, b.y + b.h); wall.addColorStop(0, '#ffd98a'); wall.addColorStop(1, '#f2a65a'); c.fillStyle = wall; c.fillRect(b.x, b.y, b.w, b.h); c.fillStyle = 'rgba(255,255,255,.18)'; for (let k = 0; k < 7; k++) c.fillRect(b.x + 8 + k * 19, b.y, 7, b.h);
      c.translate(b.x, b.y); SCENES[q.who](c, g > 0.4, g > 0.4 ? st.beat : t * 0.6); c.translate(-b.x, -b.y);
      // darkness inside, with one candle
      const fl = 0.82 + 0.18 * Math.sin(t * 11 + i * 3) * Math.sin(t * 7.3 + i); c.globalAlpha = clamp((1 - g) * 0.9); c.fillStyle = '#11143a'; c.fillRect(b.x, b.y, b.w, b.h); c.globalAlpha = 1;
      if (g < 0.95 && !st.noCandle) { const x = b.x + (q.side < 0 ? 20 : b.w - 20); c.globalAlpha = 1 - g; this.halo(c, x, b.y + 74, 70, (1 - g) * 0.62 * fl, this.warm); c.globalAlpha = 1 - g; box(c, x - 3, b.y + 80, 6, 18, 1, '#e8dcc0'); dot(c, x, b.y + 73, 3, '#ffe9a0', 6.5 * fl); c.globalAlpha = 1; }
      c.restore();
      if (g > 0.02) { c.globalAlpha = g; c.strokeStyle = 'rgba(255,240,190,.9)'; c.lineWidth = 2; c.strokeRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2); c.globalAlpha = 1; this.halo(c, b.x + b.w / 2, b.y + b.h / 2, 170, g * 0.2, this.warm); }
      // bars
      c.globalAlpha = 0.55; c.strokeStyle = g > 0.5 ? '#7a4630' : '#0c0e2c'; c.lineWidth = 2; c.beginPath(); for (const k of [0.25, 0.5, 0.75]) { c.moveTo(b.x + b.w * k, b.y); c.lineTo(b.x + b.w * k, b.y + b.h); } c.stroke(); c.globalAlpha = 1;
    });
    L.houses.forEach((q, hi) => { for (let f = 0; f < q.f; f++) { if (used.has(`${hi}:${f}`)) continue; const b = winBox(q, f); c.fillStyle = '#10133a'; c.fillRect(b.x, b.y, b.w, b.h); c.fillStyle = 'rgba(120,130,210,.16)'; c.fillRect(b.x, b.y, b.w * 0.42, b.h); c.fillRect(b.x + b.w * 0.6, b.y, b.w * 0.4, b.h); c.strokeStyle = '#0a0c28'; c.lineWidth = 2; c.beginPath(); for (const k of [0.25, 0.5, 0.75]) { c.moveTo(b.x + b.w * k, b.y); c.lineTo(b.x + b.w * k, b.y + b.h); } c.stroke(); } });
  }

  reflect(st) { // wet road
    const { c, street, t } = this; const L = street.level; c.save(); c.beginPath(); c.rect(this.x0, GROUND + 25, this.x1 - this.x0, this.y1 - GROUND); c.clip(); c.globalCompositeOperation = 'lighter';
    street.wins.forEach((q, i) => { const g = this.glow[i]; if (g < 0.02) return; const b = winBox(L.houses[q.h], q.f); const cx = b.x + b.w / 2; for (let k = 0; k < 9; k++) { const y = GROUND + 30 + k * 13 + (q.f ? 16 : 0); const ww = (b.w * 0.56 - k * 3) * (0.72 + 0.28 * Math.sin(t * 1.9 + k * 1.4 + i)); c.globalAlpha = g * 0.17 * (1 - k / 10); c.fillStyle = '#ffb45c'; c.beginPath(); c.ellipse(cx + Math.sin(t * 1.3 + k + i) * 5, y, ww, 4.2, 0, 0, TAU); c.fill(); } }); c.restore();
  }

  wires(st) {
    const { c, street, t } = this; const { dt } = st; const { edges, pos, bad, flow } = street; const paths = [];
    edges.forEach(([a, b], i) => { const q = this.swing[i]; q.v += (-q.a * 60 - q.v * 3.2) * dt; q.a += q.v * dt; const pts = curve(pos[a], pos[b]); const amp = clamp(q.a, -16, 16) + Math.sin(t * 1.1 + i * 1.9) * 1.4; for (let k = 1; k < pts.length - 1; k++) { const f = Math.sin((k / (pts.length - 1)) * Math.PI); pts[k][1] += amp * f; } paths.push(pts); const live = flow[i] && !st.dead ? 1 : 0; this.flow[i] += (live - this.flow[i]) * (1 - Math.exp(-dt * 9)); });
    const path = (p) => { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let k = 1; k < p.length - 1; k++) c.quadraticCurveTo(p[k][0], p[k][1], (p[k][0] + p[k + 1][0]) / 2, (p[k][1] + p[k + 1][1]) / 2); c.lineTo(p[p.length - 1][0], p[p.length - 1][1]); };
    c.lineCap = 'round'; c.lineJoin = 'round';
    paths.forEach((p, i) => { const f = this.flow[i]; path(p); c.strokeStyle = 'rgba(8,9,30,.85)'; c.lineWidth = 8 * this.k; c.stroke(); const tape = street.tape.has(i); c.strokeStyle = tape ? '#2f9c7c' : bad[i] ? '#8a90c4' : '#a9b0e2'; c.lineWidth = (tape ? 6.4 : 3.6) * this.k; c.stroke(); if (tape) { c.setLineDash([3, 11]); c.strokeStyle = '#b9f2d8'; c.lineWidth = 6.4 * this.k; c.lineCap = 'butt'; c.stroke(); c.setLineDash([]); c.lineCap = 'round'; } if (f > 0.02) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = f * 0.3; c.strokeStyle = '#ff9d2e'; c.lineWidth = 15; c.stroke(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = f; c.strokeStyle = '#ffd76a'; c.lineWidth = 4.4 * this.k; c.stroke(); c.strokeStyle = '#fffbe6'; c.lineWidth = 1.6 * this.k; c.stroke(); c.globalAlpha = 1; } });
    // current on its way
    paths.forEach((p, i) => { const f = this.flow[i]; if (f < 0.3) return; const n = p.length - 1; for (let k = 0; k < 2; k++) { let u = (st.beat / 8 + k / 2 + i * 0.13) % 1; if (flow[i] < 0) u = 1 - u; const m = Math.min(n - 1, Math.floor(u * n)); const r = u * n - m; const x = mix(p[m][0], p[m + 1][0], r); const y = mix(p[m][1], p[m + 1][1], r); this.halo(c, x, y, 15, 0.9 * f, this.warm); dot(c, x, y, 3, '#fffbe6'); } });
    // where wires touch
    if (!st.dead) street.hits.forEach((q, i) => { const z = 0.5 + 0.5 * Math.sin(t * 17 + q.key * 1.3) * Math.sin(t * 5.1 + q.key); this.halo(c, q.at[0], q.at[1], (24 + z * 12) * this.k, 0.5 + z * 0.4, this.hot); c.save(); c.translate(q.at[0], q.at[1]); c.rotate(t * 3 + i); c.beginPath(); for (let k = 0; k < 8; k++) { const r = (k % 2 ? 2.6 : 6 + z * 5) * this.k; c.lineTo(Math.cos((k * TAU) / 8) * r, Math.sin((k * TAU) / 8) * r); } c.closePath(); c.fillStyle = z > 0.45 ? '#fff3c9' : '#ff8a4a'; c.fill(); c.restore(); if (Math.random() < dt * 0.9) this.burst(q.at[0], q.at[1], 3, '#ffb35a', 110); });
    // meters at the windows
    street.wins.forEach((q, i) => { const [x, y] = q.at; const g = this.glow[i]; box(c, x - 9, y - 5, 18, 23, 4, '#20233f'); box(c, x - 6.5, y - 2.5, 13, 18, 3, g > 0.4 ? '#ffd76a' : '#5b6296'); dot(c, x, y + 6, 3, g > 0.4 ? '#fff' : '#2a2e55'); if (g > 0.05) this.halo(c, x, y + 6, 30, g * 0.6, this.warm); });
    // junction boxes
    for (let k = street.first; k < pos.length; k++) { const [x, y] = pos[k]; const on = street.depth[k] >= 0 && !st.dead; const hot = st.drag === k ? 1 : st.near === k ? 0.6 : 0; const r = (17 + hot * 4) * this.k; if (st.hint === k) { const p = (t * 0.9) % 1; c.globalAlpha = 1 - p; c.beginPath(); c.arc(x, y, 20 + p * 34, 0, TAU); c.strokeStyle = '#ffe28a'; c.lineWidth = 4; c.stroke(); c.globalAlpha = 1; } if (st.help > 0 && street.level.helped?.[k - street.first]) { const p = 1 - st.help; c.globalAlpha = 1 - p; c.beginPath(); c.arc(x, y, 18 + p * 46, 0, TAU); c.strokeStyle = '#8fe8c0'; c.lineWidth = 6; c.stroke(); c.globalAlpha = 1; } if (on || hot) this.halo(c, x, y, (46 + hot * 14) * this.k, on ? 0.75 : 0.35, on ? this.warm : this.cool); dot(c, x, y + 2.5, r + 3, 'rgba(6,7,26,.75)'); dot(c, x, y, r, on ? '#ffb83d' : '#6f77b8'); dot(c, x, y, r * 0.74, on ? '#fff0b8' : '#d7dbf7'); dot(c, x, y, r * 0.44, on ? '#ff8a2a' : '#4a5190'); dot(c, x - r * 0.36, y - r * 0.42, 2.8, 'rgba(255,255,255,.9)'); }
  }

  wet(a) { const { c, t } = this; c.strokeStyle = `rgba(190,205,255,${0.33 * a})`; c.lineWidth = 1.5; c.beginPath(); const w = this.x1 - this.x0; const h = this.y1 - this.y0; for (let i = 0; i < 190 * a; i++) { const v = 0.8 + hash(i) * 0.5; const y = this.y0 + ((hash(i + 40) * h + t * 980 * v) % h); const x = this.x0 + ((hash(i + 80) * w - y * 0.12 + 4000) % w); c.moveTo(x, y); c.lineTo(x - 3.4, y + 24); } c.stroke(); c.globalAlpha = 0.5 * a; for (let i = 0; i < 26; i++) { const p = (t * 1.7 + hash(i + 300)) % 1; const x = this.x0 + hash(i + 310 + Math.floor(t * 1.7 + hash(i + 300)) * 7) * w; c.beginPath(); c.ellipse(x, GROUND + 34 + hash(i + 5) * 60, p * 15, p * 4.5, 0, 0, TAU); c.strokeStyle = `rgba(200,214,255,${(1 - p) * 0.8})`; c.stroke(); } c.globalAlpha = 1; }

  fly(dt, st) {
    const { c, t } = this; c.globalCompositeOperation = 'lighter'; this.sparks = this.sparks.filter((q) => { q.t += dt; if (q.t > q.l) return false; q.vy += 420 * dt; q.x += q.vx * dt; q.y += q.vy * dt; const a = 1 - q.t / q.l; c.globalAlpha = a; c.strokeStyle = q.col; c.lineWidth = 2.4; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * 0.022, q.y - q.vy * 0.022); c.stroke(); return true; });
    const f = clamp((1 - this.bright) * (st.rain ? 0 : 1)) * (st.flies ?? 0.7); if (f > 0.02) for (let i = 0; i < 22; i++) { const x = mix(this.x0, this.x1, (hash(i + 700) + Math.sin(t * 0.13 + i) * 0.05 + 1) % 1); const y = GROUND - 246 + hash(i + 720) * 270 + Math.sin(t * 0.7 + i * 2) * 18; const a = Math.max(0, Math.sin(t * 1.4 + i * 1.9)) * f; if (a > 0.03) this.halo(c, x, y, 13, a, this.warm); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
}
export { mix, clamp, roofY };

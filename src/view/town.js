// The whole town on its hill. Every home a player brings back lights one window here, and it stays lit all day.
import { dice } from '../core/weave.js';

const TAU = Math.PI * 2;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const WARM = ['#ffd98a', '#ffc764', '#ffe7b0', '#ffb14a', '#ffd257'];
const WALLS = ['#22265f', '#1f2358', '#1d2153', '#1b1f4e', '#191c48', '#171a43', '#14173c'];
const ROWS = [322, 370, 422, 478, 538, 604, 742].map((y, k) => ({ y, u: 7.2 + k * 0.72 })); // from the hilltop down to the river
const COATS = ['#c9677a', '#3f9c98', '#d39a4a', '#7c66b8', '#4f83c4', '#6aa566', '#c77f5a']; // the colour of a house comes back with its light
export const VIEW = { w: 1600, h: 900 };
const SHORE = 742;

/** Houses and windows of the town, the same for everybody. Neighbours light up together, so a player gets a corner of the town. */
export function plan() {
  const rnd = dice(20270113); const houses = [];
  ROWS.forEach((r, k) => {
    const cx = 780; const half = 520 + k * 38; const hill = (x) => ((x - cx) / half) ** 2 * (54 - k * 8);
    const row = (from, to, real) => { for (let x = from; x < to;) {
      const cols = 2 + Math.floor(rnd() * 3); const floors = k === 6 ? 3 + Math.floor(rnd() * 3) : 2 + Math.floor(rnd() * 2.6); const w = (cols * 1.75 + 0.9) * r.u; const h = (floors * 2.15 + 0.9) * r.u; const y = r.y + hill(x + w / 2) + rnd() * 7; const wins = [];
      if (real) for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) wins.push([x + (0.9 + c * 1.75) * r.u, y - h + (0.8 + f * 2.15) * r.u, r.u * 0.95, r.u * 1.2]);
      houses.push({ row: k, real, x, y, w, h, u: r.u, wins, wall: WALLS[k], roof: Math.floor(rnd() * 4), coat: COATS[Math.floor(rnd() * COATS.length)] });
      x += w + r.u * (rnd() < 0.12 ? 1.8 : rnd() * 0.3);
    } };
    row(cx - half, Math.min(1590, cx + half), true); if (k > 3) { row(cx - half - 700, cx - half - 40, false); row(cx + half + 60, cx + half + 1100, false); } // more houses at both ends for wide screens
  });
  // a window behind another house is no window
  houses.forEach((h, i) => { h.wins = h.wins.filter(([x, y, w, ht]) => !houses.some((o, j) => j > i && x + w > o.x - 1 && x < o.x + o.w + 1 && y + ht > o.y - o.h - (o.roof === 0 ? o.u * 1.5 : 0) && y < o.y + 60)); });
  const corners = []; houses.filter((h) => h.wins.length).forEach((h) => { const last = corners[corners.length - 1]; if (last && last.row === h.row && last.n < 14) { last.list.push(h); last.n += h.wins.length; } else corners.push({ row: h.row, list: [h], n: h.wins.length, at: rnd() }); });
  const wins = []; for (const h of corners.sort((a, b) => a.at - b.at).flatMap((q) => q.list)) { h.first = wins.length; for (const q of h.wins) wins.push({ x: q[0], y: q[1], w: q[2], h: q[3], house: h, c: WARM[Math.floor(rnd() * WARM.length)], p: rnd() * TAU }); }
  return { houses, wins };
}

export class Town {
  /** @param right share of the width that the list covers */
  constructor(canvas, homes, right = 0) {
    this.right = right;
    this.cv = canvas; this.c = canvas.getContext('2d'); this.t = 0; this.pops = []; this.fires = []; this.lit = 0; this.maybe = 0; Object.assign(this, plan()); this.size = Math.min(homes, this.wins.length);
    this.glow = mk(64, 64); const g = this.glow.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,170,80,1)'); r.addColorStop(0.4, 'rgba(255,150,70,.35)'); r.addColorStop(1, 'rgba(255,140,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  }

  resize() {
    const r = this.cv.getBoundingClientRect(); const d = Math.min(window.devicePixelRatio || 1, 2, 2200 / Math.max(r.width, 1)); this.cv.width = Math.max(2, Math.round(r.width * d)); this.cv.height = Math.max(2, Math.round(r.height * d));
    const up = this.cv.height > this.cv.width * 1.15; const free = this.cv.width * (up ? 1 : 1 - this.right); this.s = Math.min(free / VIEW.w, this.cv.height / VIEW.h); const low = this.low ?? 0.13; if (up) this.s = (this.cv.height * (0.79 - low)) / VIEW.h; // an upright phone sees a part of the town, from close by
    this.ox = (free - VIEW.w * this.s) / 2; if (up) this.ox = Math.min(-60 * this.s, Math.max(free - 1560 * this.s, free / 2 - (this.eye ?? 780) * this.s)); this.oy = this.cv.height - VIEW.h * this.s - (up ? this.cv.height * low : 0); this.back = null;
  }
  /** Look at the homes from number a to number b. Only an upright phone has to turn its head. */
  look(a, b) { const q = this.wins.slice(a, Math.max(a + 1, b)); if (!q.length) return; this.eye = q.reduce((n, w) => n + w.x, 0) / q.length; this.resize(); }
  world(c) { c.setTransform(this.s, 0, 0, this.s, this.ox, this.oy); }

  /** The town with the lights it has. Drawn once, and again when more homes have light. */
  paint() {
    const b = this.back || mk(this.cv.width, this.cv.height); const c = b.getContext('2d'); const share = this.lit / this.size; const all = share >= 1; this.shown = all ? this.wins.length : this.lit; // the last player also lights the few windows left over
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; let g = c.createLinearGradient(0, 0, 0, b.height); g.addColorStop(0, '#070920'); g.addColorStop(0.42, '#161a48'); g.addColorStop(0.72, '#43367a'); g.addColorStop(1, '#241f52'); c.fillStyle = g; c.fillRect(0, 0, b.width, b.height); this.world(c);
    const rnd = dice(5); for (let i = 0; i < 300; i++) { c.globalAlpha = 0.25 + rnd() * 0.6; c.fillStyle = ['#fff', '#cfe0ff', '#ffe9c4'][i % 3]; const s = 0.8 + rnd() ** 4 * 2; c.fillRect(-600 + rnd() * 2800, -500 + rnd() * 820, s, s); } c.globalAlpha = 1;
    c.fillStyle = '#f4efe0'; c.beginPath(); c.arc(250, 218, 32, 0, TAU); c.fill(); c.fillStyle = 'rgba(190,186,190,.45)'; for (const [x, y, r] of [[241, 210, 7], [262, 228, 5], [258, 204, 3]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    c.fillStyle = '#242861'; c.beginPath(); c.moveTo(-700, 640); c.quadraticCurveTo(120, 330, 780, 262); c.quadraticCurveTo(1440, 330, 2300, 640); c.lineTo(2300, 900); c.lineTo(-700, 900); c.fill();
    // the temple tower on the hilltop, and the tank everybody complains about
    c.fillStyle = '#282c69'; for (let q = 0; q < 7; q++) c.fillRect(724 + q * 7, 262 - q * 17, 112 - q * 14, 18); c.beginPath(); c.arc(780, 145, 6, 0, TAU); c.fill(); c.fillRect(1030, 218, 52, 30); c.fillRect(1037, 246, 5, 60); c.fillRect(1070, 246, 5, 60);
    if (share > 0) { g = c.createRadialGradient(780, 560, 60, 780, 560, 1000); g.addColorStop(0, `rgba(255,170,80,${0.05 + share * 0.3})`); g.addColorStop(1, 'rgba(255,150,70,0)'); c.fillStyle = g; c.fillRect(-700, -300, 3000, 1200); }
    for (const h of this.houses) this.house(c, h, h.wins.length ? Math.max(0, Math.min(1, (this.shown - h.first) / h.wins.length)) : all && h.real ? 1 : 0);
    g = c.createLinearGradient(0, SHORE, 0, 900); g.addColorStop(0, '#0e1136'); g.addColorStop(1, '#1d1c4e'); c.fillStyle = g; c.fillRect(-900, SHORE, 4000, 600); this.back = b; this.drawn = this.lit;
  }
  house(c, h, on) { // colour comes back with the light
    const top = h.y - h.h; const roof = () => { if (h.roof === 0) { c.beginPath(); c.moveTo(h.x - h.u * 0.3, top); c.lineTo(h.x + h.w / 2, top - h.u * 1.4); c.lineTo(h.x + h.w + h.u * 0.3, top); c.fill(); } else if (h.roof === 1) c.fillRect(h.x + h.w * 0.6, top - h.u, h.u * 1.5, h.u); else if (h.roof === 2) { c.fillRect(h.x + h.w * 0.3, top - h.u * 1.5, 1.6, h.u * 1.5); c.fillRect(h.x + h.w * 0.3 - h.u * 0.4, top - h.u * 1.4, h.u * 0.8, 1.4); } };
    c.fillStyle = h.wall; c.fillRect(h.x, top, h.w, h.h + 60); roof(); if (on) { c.globalAlpha = 0.25 + on * 0.5; c.fillStyle = h.coat; c.fillRect(h.x, top, h.w, h.h + 60); roof(); c.globalAlpha = 1; }
    c.fillStyle = on ? 'rgba(255,240,200,.3)' : 'rgba(150,160,240,.16)'; c.fillRect(h.x, top, h.w, h.u * 0.24); c.fillStyle = 'rgba(5,6,28,.28)'; c.fillRect(h.x + h.w - h.u * 0.32, top, h.u * 0.32, h.h + 60);
    h.wins.forEach((q, k) => { const lit = h.first + k < this.shown; if (lit) { const r = h.u * 1.9; c.globalAlpha = 0.34; c.drawImage(this.glow, q[0] + q[2] / 2 - r, q[1] + q[3] / 2 - r, r * 2, r * 2); c.globalAlpha = 1; } c.fillStyle = lit ? this.wins[h.first + k].c : '#0c0f33'; c.fillRect(q[0], q[1], q[2], q[3]); });
  }

  /** How many homes have light, and how many more a player is bringing back at this moment. */
  set(lit, maybe = 0, quiet = false) {
    const a = quiet ? this.size : this.lit + this.maybe; this.lit = Math.min(this.size, lit); this.maybe = Math.min(maybe, this.size - this.lit); const b = this.lit + this.maybe; for (let i = a; i < b && i - a < 90; i++) this.pops.push({ i, t: -(i - a) * 0.05 });
  }

  draw(dt, { blocks = [], own = null, party = false } = {}) {
    this.t += dt; const { c, t } = this; if (!this.back || this.drawn !== this.lit) this.paint(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.drawImage(this.back, 0, 0); this.world(c);
    const n = this.lit + this.maybe; const hidden = new Set(); this.pops = this.pops.filter((q) => { q.t += dt; if (q.t < 0) hidden.add(q.i); return q.t < 0.9; });
    for (let i = 0; i < n; i++) { // the river below shows every light, and here and there somebody walks past a lamp
      const q = this.wins[i]; if (i >= this.lit) { if (hidden.has(i)) continue; const r = q.w * 2; c.globalAlpha = 0.5 + 0.2 * Math.sin(t * 5 + i); c.drawImage(this.glow, q.x + q.w / 2 - r, q.y + q.h / 2 - r, r * 2, r * 2); c.globalAlpha = own ? 1 : 0.7 + 0.3 * Math.sin(t * 6 + i); c.fillStyle = own ? '#fff3cf' : q.c; c.fillRect(q.x, q.y, q.w, q.h); } else if (Math.sin(t * 0.35 + q.p * 40) > 0.992) { c.globalAlpha = 0.4; c.fillStyle = '#5a3524'; c.fillRect(q.x, q.y, q.w, q.h); }
      if (q.house.row > 2) { const y = SHORE + 7 + (6 - q.house.row) * 24 + ((i * 37) % 40); const ww = q.w * (1.5 + 0.7 * Math.sin(t * 1.6 + i * 2)); c.globalAlpha = 0.2 + 0.1 * Math.sin(t * 2 + i); c.fillStyle = q.c; c.fillRect(q.x + q.w / 2 - ww / 2 + Math.sin(t + i) * 2, y, ww, 2.2); }
    }
    c.lineWidth = 2; c.strokeStyle = '#ffe28a'; for (const q of this.pops) if (q.t >= 0) { const w = this.wins[q.i]; const k = q.t / 0.9; c.globalAlpha = (1 - k) * 0.75; c.beginPath(); c.arc(w.x + w.w / 2, w.y + w.h / 2, 5 + k * 26, 0, TAU); c.stroke(); }
    if (party) { c.globalCompositeOperation = 'lighter'; this.fireworks(dt); c.globalCompositeOperation = 'source-over'; } c.globalAlpha = 1; this.names(blocks);
  }
  /** Three letters over the houses a player lit. The newest one is the biggest. */
  names(blocks) {
    const { c } = this; c.textAlign = 'center'; const taken = []; blocks.forEach((b, k) => { const w = this.wins[Math.min(this.wins.length - 1, b.from + Math.floor(b.homes / 2))]; if (!w || !b.homes) return; const h = w.house; const size = k ? 21 : 34; const x = h.x + h.w / 2; let y = h.y - h.h - h.u * 1.5 - 5; if (taken.some((q) => Math.abs(q[0] - x) < 62 && Math.abs(q[1] - y) < 26)) return; taken.push([x, y]); y += Math.sin(this.t * 1.4 + b.from) * 1.5; c.globalAlpha = k ? 0.95 - k * 0.02 : 1; c.font = `400 ${size}px Shrikhand, serif`; c.lineJoin = 'round'; c.lineWidth = size * 0.22; c.strokeStyle = '#0a0c28'; c.strokeText(b.name, x, y); c.fillStyle = k ? '#ffe9b0' : '#ffd257'; c.fillText(b.name, x, y); }); c.globalAlpha = 1;
  }
  fireworks(dt) {
    const { c } = this; if (Math.random() < dt * 1.6 && this.fires.length < 5) { const x = 220 + Math.random() * 1100; const y = 70 + Math.random() * 190; const col = ['#ffd257', '#ff8fa3', '#8fe0c0', '#9fc4ff'][Math.floor(Math.random() * 4)]; this.fires.push({ x, y, col, t: 0, n: 26 + Math.floor(Math.random() * 14), r: 80 + Math.random() * 90 }); }
    for (const f of this.fires) { f.t += dt; const k = Math.min(1, f.t / 1.5); const r = f.r * (1 - (1 - k) ** 3); c.globalAlpha = 1 - k; c.strokeStyle = f.col; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i < f.n; i++) { const a = (i / f.n) * TAU; const y = f.y + Math.sin(a) * r + k * k * 34; c.moveTo(f.x + Math.cos(a) * r * 0.8, f.y + Math.sin(a) * r * 0.8 + k * k * 30); c.lineTo(f.x + Math.cos(a) * r, y); } c.stroke(); } this.fires = this.fires.filter((f) => f.t < 1.5);
  }
}

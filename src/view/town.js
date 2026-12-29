// The whole town on its hill. Every home a player brings back lights one window here, and it stays lit all day.
import { dice } from '../core/weave.js';

const TAU = Math.PI * 2;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const WARM = ['#ffd98a', '#ffc764', '#ffe7b0', '#ffb14a', '#ffd257'];
const ROWS = [ // from the hilltop down to the river: where the row stands, how big its houses are
  { y: 372, u: 9.5, wall: ['#20245a', '#262a63'] }, { y: 446, u: 11, wall: ['#1d2152', '#242860'] }, { y: 530, u: 12.8, wall: ['#1a1e4b', '#212658'] }, { y: 626, u: 15, wall: ['#171a43', '#1e2350'] }, { y: 738, u: 17.6, wall: ['#14173b', '#1a1f48'] },
];
export const VIEW = { w: 1600, h: 900 };
const SHORE = 752;

/** Houses and windows of the town. The same for everybody; houses light up in a scattered order, windows of one house together. */
export function plan(homes) {
  const rnd = dice(20270113); const houses = [];
  ROWS.forEach((r, k) => {
    const cx = 760; const half = 560 + k * 74; const hill = (x) => ((x - cx) / half) ** 2 * (70 - k * 13);
    for (let x = cx - half; x < cx + half;) {
      const cols = 2 + Math.floor(rnd() * 3); const floors = 1 + Math.floor(rnd() * (k === 0 ? 3 : 4)); const w = (cols * 1.75 + 0.9) * r.u; const h = (floors * 2.15 + 0.9) * r.u; const y = r.y + hill(x + w / 2) + rnd() * 9; const wins = [];
      for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) wins.push([x + (0.9 + c * 1.75) * r.u, y - h + (0.8 + f * 2.15) * r.u, r.u * 0.92, r.u * 1.18]);
      houses.push({ row: k, x, y, w, h, u: r.u, wins, wall: r.wall[Math.floor(rnd() * 2)], roof: Math.floor(rnd() * 4), n: rnd() });
      x += w + r.u * (0.25 + (rnd() < 0.16 ? 2.6 : rnd() * 0.5));
    }
  });
  const order = houses.map((h, i) => [h, h.n - h.row * 0.05, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(([h]) => h); const wins = [];
  for (const h of order) { h.first = wins.length; for (const q of h.wins) { if (wins.length >= homes) break; wins.push({ x: q[0], y: q[1], w: q[2], h: q[3], house: h, c: WARM[Math.floor(rnd() * WARM.length)], p: rnd() * TAU }); } }
  return { houses, wins };
}

export class Town {
  constructor(canvas, homes) { this.cv = canvas; this.c = canvas.getContext('2d'); this.size = homes; this.t = 0; this.pops = []; this.sent = 0; this.fires = []; Object.assign(this, plan(homes)); this.size = Math.min(homes, this.wins.length); this.lit = 0; this.maybe = 0; }

  resize() {
    const r = this.cv.getBoundingClientRect(); const d = Math.min(window.devicePixelRatio || 1, 2, 2200 / Math.max(r.width, 1)); this.cv.width = Math.max(2, Math.round(r.width * d)); this.cv.height = Math.max(2, Math.round(r.height * d));
    this.s = Math.max(this.cv.width / VIEW.w, this.cv.height / VIEW.h); this.ox = (this.cv.width - VIEW.w * this.s) * 0.42; this.oy = this.cv.height - VIEW.h * this.s; this.back = null;
  }
  world(c) { c.setTransform(this.s, 0, 0, this.s, this.ox, this.oy); }

  paint() { // sky, hill and dark houses stand still
    const b = mk(this.cv.width, this.cv.height); const c = b.getContext('2d'); let g = c.createLinearGradient(0, 0, 0, b.height); g.addColorStop(0, '#070920'); g.addColorStop(0.5, '#171b49'); g.addColorStop(0.83, '#3a3170'); g.addColorStop(1, '#241f52'); c.fillStyle = g; c.fillRect(0, 0, b.width, b.height); this.world(c);
    const rnd = dice(5); for (let i = 0; i < 260; i++) { c.globalAlpha = 0.25 + rnd() * 0.6; c.fillStyle = ['#fff', '#cfe0ff', '#ffe9c4'][i % 3]; const s = 0.8 + rnd() ** 4 * 2; c.fillRect(-300 + rnd() * 2200, -260 + rnd() * 560, s, s); } c.globalAlpha = 1;
    c.fillStyle = '#f4efe0'; c.beginPath(); c.arc(1330, 118, 34, 0, TAU); c.fill(); c.fillStyle = 'rgba(190,186,190,.45)'; for (const [x, y, r] of [[1321, 110, 7], [1342, 128, 5], [1338, 104, 3]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    c.fillStyle = '#151943'; c.beginPath(); c.moveTo(-400, 520); c.quadraticCurveTo(300, 330, 760, 268); c.quadraticCurveTo(1240, 330, 2000, 520); c.lineTo(2000, 900); c.lineTo(-400, 900); c.fill();
    // the temple tower on the hilltop, and the tank everybody complains about
    c.fillStyle = '#1b1f50'; for (let q = 0; q < 7; q++) c.fillRect(700 + q * 7, 292 - q * 20, 120 - q * 14, 22); c.beginPath(); c.arc(760, 146, 8, 0, TAU); c.fill(); c.fillRect(1010, 236, 58, 34); c.fillRect(1018, 268, 5, 60); c.fillRect(1055, 268, 5, 60);
    let row = -1; for (const h of this.houses) { if (h.row !== row) { row = h.row; c.fillStyle = `rgba(12,14,44,${0.16 + row * 0.03})`; c.fillRect(-500, ROWS[row].y - 90, 2700, 1000); } this.house(c, h); }
    g = c.createLinearGradient(0, SHORE, 0, 900); g.addColorStop(0, '#10133a'); g.addColorStop(1, '#1d1c4e'); c.fillStyle = g; c.fillRect(-500, SHORE, 2700, 200); this.back = b;
  }
  house(c, h) {
    c.fillStyle = h.wall; c.fillRect(h.x, h.y - h.h, h.w, h.h + 60); c.fillStyle = 'rgba(140,150,235,.13)'; c.fillRect(h.x, h.y - h.h, h.w, h.u * 0.26); c.fillStyle = 'rgba(5,6,28,.25)'; c.fillRect(h.x + h.w - h.u * 0.35, h.y - h.h, h.u * 0.35, h.h);
    c.fillStyle = h.wall; if (h.roof === 0) { c.beginPath(); c.moveTo(h.x - h.u * 0.3, h.y - h.h); c.lineTo(h.x + h.w / 2, h.y - h.h - h.u * 1.5); c.lineTo(h.x + h.w + h.u * 0.3, h.y - h.h); c.fill(); } else if (h.roof === 1) c.fillRect(h.x + h.w * 0.62, h.y - h.h - h.u, h.u * 1.4, h.u); else if (h.roof === 2) { c.fillRect(h.x + h.w * 0.3, h.y - h.h - h.u * 1.5, 1.6, h.u * 1.5); c.fillRect(h.x + h.w * 0.3 - h.u * 0.4, h.y - h.h - h.u * 1.4, h.u * 0.8, 1.4); }
    c.fillStyle = '#0c0f33'; for (const q of h.wins) c.fillRect(q[0], q[1], q[2], q[3]);
  }

  /** How many homes have light, and how many more a player is bringing back at this moment. */
  set(lit, maybe = 0) {
    const a = this.lit + this.maybe; const b = Math.min(this.size, lit) + Math.min(maybe, Math.max(0, this.size - lit)); for (let i = a; i < b && i - a < 80; i++) this.pops.push({ i, t: -(i - a) * 0.05 }); this.lit = Math.min(this.size, lit); this.maybe = b - this.lit;
  }

  draw(dt, { blocks = [], own = null, party = false } = {}) {
    this.t += dt; const { c, t } = this; if (!this.back) this.paint(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.drawImage(this.back, 0, 0); this.world(c);
    const n = this.lit + this.maybe; const hidden = new Set(this.pops.filter((q) => q.t < 0).map((q) => q.i)); this.pops.forEach((q) => { q.t += dt; }); this.pops = this.pops.filter((q) => q.t < 0.9);
    const glow = Math.min(1, n / this.size); if (n) { const g = c.createRadialGradient(760, 600, 40, 760, 600, 900); g.addColorStop(0, `rgba(255,170,80,${0.05 + glow * 0.2})`); g.addColorStop(1, 'rgba(255,150,70,0)'); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(-500, 100, 2700, 900); c.globalCompositeOperation = 'source-over'; }
    for (let i = 0; i < n; i++) { if (hidden.has(i)) continue; const q = this.wins[i]; const mine = own && i >= own[0] && i < own[1]; const new1 = i >= this.lit; c.globalAlpha = new1 ? 0.62 + 0.38 * Math.sin(t * 6 + i) : 0.86 + 0.14 * Math.sin(t * 0.9 + q.p); c.fillStyle = mine ? '#fff6d8' : q.c; c.fillRect(q.x, q.y, q.w, q.h); }
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { if (hidden.has(i)) continue; const q = this.wins[i]; const mine = own && i >= own[0] && i < own[1]; const k = q.w * (mine ? 1.5 : 0.8); c.globalAlpha = mine ? 0.26 + 0.08 * Math.sin(t * 3 + i) : 0.13; c.fillStyle = '#ff9d3c'; c.fillRect(q.x - k, q.y - k, q.w + k * 2, q.h + k * 2); if (q.house.row > 1) { const y = SHORE + 8 + (4 - q.house.row) * 26 + ((i * 37) % 60); c.globalAlpha = 0.1 + 0.07 * Math.sin(t * 2 + i); c.fillStyle = q.c; const ww = q.w * (1.2 + 0.5 * Math.sin(t * 1.6 + i * 2)); c.fillRect(q.x + q.w / 2 - ww / 2 + Math.sin(t + i) * 2, y, ww, 2.6); } }
    for (const q of this.pops) if (q.t >= 0) { const w = this.wins[q.i]; const k = q.t / 0.9; c.globalAlpha = (1 - k) * 0.8; c.strokeStyle = '#ffe28a'; c.lineWidth = 3 * (1 - k); c.beginPath(); c.arc(w.x + w.w / 2, w.y + w.h / 2, 6 + k * 34, 0, TAU); c.stroke(); }
    if (party) this.fireworks(dt); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; this.names(blocks);
  }
  /** Three letters over the houses a player lit. The newest one is the biggest. */
  names(blocks) {
    const { c } = this; c.textAlign = 'center'; const taken = []; blocks.forEach((b, k) => { const w = this.wins[Math.min(this.wins.length - 1, b.from + Math.floor(b.homes / 2))]; if (!w || !b.homes) return; const h = w.house; const size = k ? 21 : 34; const x = h.x + h.w / 2; let y = h.y - h.h - h.u * 1.5 - 5; if (taken.some((q) => Math.abs(q[0] - x) < 62 && Math.abs(q[1] - y) < 26)) return; taken.push([x, y]); y += Math.sin(this.t * 1.4 + b.from) * 1.5; c.globalAlpha = k ? 0.92 - k * 0.04 : 1; c.font = `400 ${size}px Shrikhand, serif`; c.lineJoin = 'round'; c.lineWidth = size * 0.22; c.strokeStyle = '#0a0c28'; c.strokeText(b.name, x, y); c.fillStyle = k ? '#ffe9b0' : '#ffd257'; c.fillText(b.name, x, y); }); c.globalAlpha = 1;
  }
  fireworks(dt) {
    const { c } = this; if (Math.random() < dt * 1.6 && this.fires.length < 5) { const x = 220 + Math.random() * 1100; const y = 70 + Math.random() * 190; const col = ['#ffd257', '#ff8fa3', '#8fe0c0', '#9fc4ff'][Math.floor(Math.random() * 4)]; this.fires.push({ x, y, col, t: 0, n: 26 + Math.floor(Math.random() * 14), r: 80 + Math.random() * 90 }); }
    for (const f of this.fires) { f.t += dt; const k = Math.min(1, f.t / 1.5); const r = f.r * (1 - (1 - k) ** 3); c.globalAlpha = 1 - k; c.strokeStyle = f.col; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i < f.n; i++) { const a = (i / f.n) * TAU; const y = f.y + Math.sin(a) * r + k * k * 34; c.moveTo(f.x + Math.cos(a) * r * 0.8, f.y + Math.sin(a) * r * 0.8 + k * k * 30); c.lineTo(f.x + Math.cos(a) * r, y); } c.stroke(); } this.fires = this.fires.filter((f) => f.t < 1.5);
  }
}

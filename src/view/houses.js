// The street in full colour. scene.js darkens it for the night and gives the colour back wherever a window is lit.
import { GROUND, SHOP, FLOOR, WIN, winBox } from '../core/graph.js';
import { box, dot, line, rr } from './people.js';

const TAU = Math.PI * 2;
const PAINT = [
  { wall: '#3fa39c', deep: '#2b7f7c', trim: '#f6e7c4', wood: '#c8573c' },
  { wall: '#e08a86', deep: '#c26a6c', trim: '#fff0dc', wood: '#2f7d84' },
  { wall: '#e2a748', deep: '#c08530', trim: '#fff3d8', wood: '#3c6fa8' },
  { wall: '#9a86c9', deep: '#7767a8', trim: '#f8ead2', wood: '#e2a03c' },
  { wall: '#86c09a', deep: '#659f7c', trim: '#fff4dc', wood: '#b0473f' },
  { wall: '#c96b4b', deep: '#a65237', trim: '#f7e3c0', wood: '#3d8c80' },
  { wall: '#6ea3d3', deep: '#4f83b4', trim: '#fff1d6', wood: '#d9713e' },
];
const SIGN = { tea: ['Tea · Coffee', '#c8372d'], tailor: ['Moonlight Tailors', '#24508c'], radio: ['Radio House', '#1f7a5c'], books: ['New Book Depot', '#7a2f6b'], cycle: ['Cycle Works', '#b5651d'], carrom: ['Youth Club', '#2d6a8c'] };
const shade = (c, x, y, w, h, a, b) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x, y, w, h); };

export const roofY = (h) => GROUND - SHOP - h.f * FLOOR;

function windowFrame(c, h, f, p) {
  const b = winBox(h, f);
  // sunshade, frame, open shutters, sill with pots
  c.fillStyle = p.deep; c.fillRect(b.x - 24, b.y - 20, b.w + 48, 5);
  c.beginPath(); c.moveTo(b.x - 26, b.y - 15); c.lineTo(b.x + b.w + 26, b.y - 15); c.lineTo(b.x + b.w + 18, b.y - 7); c.lineTo(b.x - 18, b.y - 7); c.closePath(); c.fillStyle = p.trim; c.fill();
  box(c, b.x - 7, b.y - 7, b.w + 14, b.h + 14, 4, p.trim);
  box(c, b.x - 3, b.y - 3, b.w + 6, b.h + 6, 2, p.wood);
  c.fillStyle = '#2a2033'; c.fillRect(b.x, b.y, b.w, b.h);
  box(c, b.x - 12, b.y + b.h + 5, b.w + 24, 8, 2, p.trim);
}

function shopFront(c, h, p, seed) {
  const y = GROUND - SHOP; const x = h.x;
  shade(c, x, y, h.w, SHOP, p.deep, p.deep); c.fillStyle = p.trim; c.fillRect(x - 5, y - 6, h.w + 10, 9);
  if (!h.shop) { // a front door, steps, a garland and a chalk pattern
    const d = x + h.w / 2 - 27; box(c, d - 6, y + 14, 66, SHOP - 14, 3, p.trim); box(c, d, y + 20, 26, SHOP - 20, 1, p.wood); box(c, d + 28, y + 20, 26, SHOP - 20, 1, p.wood); for (const k of [0, 28]) { box(c, d + k + 5, y + 28, 16, 26, 2, 'rgba(0,0,0,.18)'); box(c, d + k + 5, y + 62, 16, 26, 2, 'rgba(0,0,0,.18)'); } for (let i = 0; i < 9; i++) dot(c, d - 2 + i * 7.2, y + 20 + Math.sin((i / 8) * Math.PI) * 7, 4, i % 2 ? '#ff9d2e' : '#ffd23f'); box(c, d - 16, GROUND - 8, 86, 8, 2, '#b9ab98'); for (const k of [-54, 96]) { box(c, d + k - 2, y + 30, 30, 32, 2, p.trim); c.fillStyle = '#2a2033'; c.fillRect(d + k + 2, y + 34, 22, 24); }
    return;
  }
  const [name, col] = SIGN[h.shop];
  box(c, x + 12, y + 4, h.w - 24, 27, 4, col); box(c, x + 15, y + 7, h.w - 30, 21, 3, 'rgba(255,255,255,.12)'); c.fillStyle = '#ffeec2'; c.font = '19px Shrikhand, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, x + h.w / 2, y + 18.5, h.w - 40);
  const sx = x + 18; const sw = h.w - 36; const sy = y + 36; const sh = SHOP - 36;
  if (h.shop === 'tea') { box(c, sx, sy, sw, sh, 2, '#3a2a2a'); for (let i = 0; i < 6; i++) { box(c, sx + 12 + i * ((sw - 24) / 6), sy + 7, 15, 19, 4, ['#f0c14b', '#e8734a', '#f6e3b4', '#8fbf6a', '#f0c14b', '#d9a0c0'][i]); c.fillStyle = '#c0392b'; c.fillRect(sx + 12 + i * ((sw - 24) / 6), sy + 5, 15, 4); } c.fillStyle = '#7a4a32'; c.fillRect(sx, sy + 28, sw, 3); box(c, sx - 4, sy + 42, sw + 8, sh - 42, 2, '#5c87a0'); box(c, sx + 18, sy + 28, 30, 15, 6, '#c9d2da'); line(c, [[sx + 46, sy + 33], [sx + 57, sy + 28]], 4, '#c9d2da'); for (let i = 0; i < 4; i++) box(c, sx + 84 + i * 12, sy + 33, 8, 10, 1, '#e8b27a'); const aw = sw + 28; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(sx - 14 + (i * aw) / 9, sy - 4); c.lineTo(sx - 14 + ((i + 1) * aw) / 9, sy - 4); c.lineTo(sx - 18 + ((i + 1) * (aw + 8)) / 9, sy + 11); c.lineTo(sx - 18 + (i * (aw + 8)) / 9, sy + 11); c.closePath(); c.fillStyle = i % 2 ? '#fff0da' : '#d8453a'; c.fill(); } } else if (h.shop === 'tailor') { box(c, sx, sy, sw, sh, 2, '#40304a'); for (let i = 0; i < 5; i++) { const q = sx + 16 + i * ((sw - 30) / 4.6); line(c, [[q, sy + 4], [q, sy + 10]], 1.5, '#cfc6d8'); c.beginPath(); c.moveTo(q - 13, sy + 13); c.lineTo(q - 5, sy + 9); c.lineTo(q + 5, sy + 9); c.lineTo(q + 13, sy + 13); c.lineTo(q + 9, sy + 22); c.lineTo(q + 9, sy + 46); c.lineTo(q - 9, sy + 46); c.lineTo(q - 9, sy + 22); c.closePath(); c.fillStyle = ['#ff8fa3', '#ffd166', '#73c8a9', '#8fb8ff', '#ff9f5a'][i]; c.fill(); } } else { const n = 13; for (let i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#8d99a8' : '#a3afbd'; c.fillRect(sx, sy + (i * sh) / n, sw, sh / n + 0.6); } box(c, sx + sw / 2 - 9, sy + sh - 11, 18, 5, 2, '#4a5461'); if (h.shop === 'radio') { c.save(); c.translate(sx + sw / 2, sy + 28); c.strokeStyle = '#f4ead4'; c.lineWidth = 3; for (let i = 1; i < 4; i++) { c.beginPath(); c.arc(0, 8, i * 8, 1.2 * Math.PI, 1.8 * Math.PI); c.stroke(); } dot(c, 0, 8, 4, '#f4ead4'); c.restore(); } if (h.shop === 'cycle') { c.save(); c.translate(sx + sw / 2, sy + 34); c.strokeStyle = '#ffe3a8'; c.lineWidth = 2.4; for (const q of [-21, 21]) { c.beginPath(); c.arc(q, 6, 13, 0, TAU); c.stroke(); } line(c, [[-21, 6], [-6, -12], [14, -12], [0, 6], [-21, 6]], 2.4, '#ffe3a8'); line(c, [[0, 6], [-8, -16]], 2.4, '#ffe3a8'); line(c, [[21, 6], [12, -18], [18, -20]], 2.4, '#ffe3a8'); c.restore(); } if (h.shop === 'carrom') { c.save(); c.translate(sx + sw / 2, sy + 31); c.strokeStyle = '#fff0cf'; c.lineWidth = 3; c.strokeRect(-22, -22, 44, 44); c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.stroke(); for (const [a, b] of [[-16, -16], [16, -16], [-16, 16], [16, 16]]) dot(c, a, b, 3.4, '#fff0cf'); c.restore(); } if (h.shop === 'books') for (let i = 0; i < 7; i++) box(c, sx + sw / 2 - 40 + i * 12, sy + 14 + (i % 3) * 5, 10, 36 - (i % 3) * 5, 1, ['#d8453a', '#f0c14b', '#3f8f86', '#f4ead4', '#7a5bb0', '#e8734a', '#5a8fc0'][i]); }
}

export function house(c, h, i) {
  const p = PAINT[h.style % PAINT.length];
  const top = roofY(h);
  shade(c, h.x, top, h.w, GROUND - top, p.wall, p.wall);
  // weather: damp streaks and patches of old plaster
  c.save(); c.beginPath(); c.rect(h.x, top, h.w, GROUND - top); c.clip();
  for (let k = 0; k < 9; k++) { const x = h.x + ((k * 47 + i * 31) % h.w); c.fillStyle = 'rgba(40,30,60,.07)'; c.beginPath(); c.moveTo(x, top); c.lineTo(x + 14, top); c.lineTo(x + 9, top + 30 + ((k * 53) % 90)); c.lineTo(x + 5, top + 24 + ((k * 53) % 90)); c.closePath(); c.fill(); }
  c.restore();
  c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(h.x, top, 6, GROUND - top); c.fillStyle = 'rgba(30,20,60,.16)'; c.fillRect(h.x + h.w - 9, top, 9, GROUND - top);
  // parapet with cut-outs
  box(c, h.x - 7, top - 30, h.w + 14, 32, 3, p.wall); c.fillStyle = p.trim; c.fillRect(h.x - 10, top - 33, h.w + 20, 7); c.fillRect(h.x - 7, top - 2, h.w + 14, 6);
  const n = Math.floor(h.w / 30); for (let k = 0; k < n; k++) { const x = h.x + 15 + k * ((h.w - 30) / (n - 1)); if (h.style % 3 === 0) { dot(c, x, top - 13, 7, p.deep); dot(c, x, top - 13, 3, p.trim); } else if (h.style % 3 === 1) { c.save(); c.translate(x, top - 13); c.rotate(Math.PI / 4); c.fillStyle = p.deep; c.fillRect(-6, -6, 12, 12); c.restore(); } else { box(c, x - 4, top - 22, 8, 17, 4, p.deep); } }
  for (let f = 0; f < h.f; f++) { if (f) { c.fillStyle = p.trim; c.fillRect(h.x - 4, GROUND - SHOP - f * FLOOR - 3, h.w + 8, 6); } windowFrame(c, h, f, p); }
  shopFront(c, h, p, i);
}

export function roofThings(c, h, i) {
  const y = roofY(h) - 33; const kind = (i * 3 + h.style) % 5;
  if (kind === 0 || kind === 3) { const x = h.x + h.w - 66; box(c, x - 4, y - 12, 52, 12, 1, '#7d6c78'); box(c, x, y - 52, 44, 42, 6, '#23242e'); for (let k = 0; k < 4; k++) { c.fillStyle = 'rgba(255,255,255,.09)'; c.fillRect(x, y - 46 + k * 10, 44, 3); } box(c, x + 12, y - 58, 20, 8, 3, '#23242e'); }
  if (kind === 1 || kind === 3) { const x = h.x + 34; line(c, [[x, y], [x, y - 26]], 4, '#8a93a3'); c.save(); c.translate(x, y - 34); c.rotate(-0.6); c.beginPath(); c.ellipse(0, 0, 21, 9, 0, 0, TAU); c.fillStyle = '#d5dbe4'; c.fill(); c.restore(); line(c, [[x, y - 34], [x + 13, y - 50]], 2, '#8a93a3'); dot(c, x + 13, y - 50, 3, '#d23b2f'); }
  if (kind === 2) { const x = h.x + 26; line(c, [[x, y], [x, y - 74]], 3, '#8a93a3'); for (let k = 0; k < 5; k++) line(c, [[x - 20 + k * 2, y - 72 + k * 9], [x + 20 - k * 2, y - 72 + k * 9]], 2, '#8a93a3'); }
  if (kind === 4 || kind === 2) { const x = h.x + h.w - 50; box(c, x, y - 18, 24, 18, 2, '#c8573c'); for (let k = 0; k < 9; k++) dot(c, x + 12 + Math.cos(k * 0.7) * 11, y - 28 + Math.sin(k * 1.9) * 8, 7, k % 2 ? '#3f8f4f' : '#57a85f'); }
}

export function streetThings(c, seed) { // parked for the night
  const g = GROUND;
  if (seed % 3 !== 1) { // auto-rickshaw
    const x = seed % 2 ? 560 : 1000; c.save(); c.translate(x, g + 26); dot(c, -36, 0, 13, '#1c1c24'); dot(c, 42, 0, 13, '#1c1c24'); dot(c, -36, 0, 5, '#9aa4b0'); dot(c, 42, 0, 5, '#9aa4b0'); c.beginPath(); c.moveTo(-60, -6); c.lineTo(-62, -40); c.quadraticCurveTo(-60, -50, -48, -50); c.lineTo(66, -36); c.lineTo(70, -6); c.closePath(); c.fillStyle = '#2f8f4e'; c.fill(); c.beginPath(); c.moveTo(-60, -44); c.quadraticCurveTo(-56, -92, -18, -94); c.lineTo(28, -92); c.quadraticCurveTo(48, -86, 56, -40); c.lineTo(44, -40); c.quadraticCurveTo(38, -74, 20, -78); c.lineTo(-24, -78); c.lineTo(-30, -44); c.closePath(); c.fillStyle = '#f2b92e'; c.fill(); box(c, -20, -56, 40, 22, 4, '#7a2f3b'); dot(c, 66, -28, 6, '#fff2c0'); c.restore();
  }
  { const x = seed % 2 ? 1010 : 470; c.save(); c.translate(x, g + 30); c.beginPath(); c.ellipse(0, -8, 30, 13, 0, 0, TAU); c.fillStyle = '#c98f5a'; c.fill(); dot(c, 26, -14, 11, '#c98f5a', 9); line(c, [[-28, -8], [-38, -16], [-34, -22]], 5, '#c98f5a'); c.beginPath(); c.moveTo(20, -21); c.lineTo(17, -32); c.lineTo(28, -23); c.fillStyle = '#9a6238'; c.fill(); line(c, [[26, -13], [31, -12]], 1.6, '#4a2c1a'); dot(c, 36, -13, 2.6, '#2b1a18'); c.restore(); } // the dog, asleep
  { const x = seed % 2 ? 214 : 742; c.save(); c.translate(x, g + 14); c.strokeStyle = '#2b2f3c'; c.lineWidth = 3; for (const q of [-23, 23]) { c.beginPath(); c.arc(q, 0, 17, 0, TAU); c.stroke(); } line(c, [[-23, 0], [-8, -22], [14, -22], [0, 0], [-23, 0]], 3.4, '#c23b3b'); line(c, [[0, 0], [-10, -28]], 3, '#c23b3b'); line(c, [[23, 0], [13, -31], [22, -34]], 3, '#c23b3b'); box(c, -19, -32, 17, 5, 2, '#22242d'); c.restore(); }
}

export function tree(c, t) {
  line(c, [[t.x + 6, GROUND], [t.x + 2, t.y + t.r * 0.4]], 22, '#6b4532'); line(c, [[t.x + 2, t.y + t.r * 0.9], [t.x + t.r * 0.5, t.y + 6]], 9, '#6b4532'); line(c, [[t.x + 2, t.y + t.r * 0.7], [t.x - t.r * 0.45, t.y]], 9, '#6b4532');
  for (let k = 0; k < 26; k++) { const a = k * 2.39996; const d = Math.sqrt((k + 0.4) / 26) * t.r * 0.74; dot(c, t.x + Math.cos(a) * d, t.y + Math.sin(a) * d, t.r * 0.3, ['#2f7a4a', '#3c8f56', '#4fa765', '#2a6b45'][k % 4]); }
  for (let k = 0; k < 16; k++) { const a = k * 2.39996 + 1; const d = Math.sqrt((k + 0.5) / 16) * t.r * 0.72; dot(c, t.x + Math.cos(a) * d, t.y + Math.sin(a) * d, 4.4, k % 3 ? '#ff8a5c' : '#ffd36a'); }
}

/** A washing line with saris: fixed, and wet. */
export function washing(c, l, sway) {
  const a = l[0]; const b = l[l.length - 1]; for (const p of [a, b]) { line(c, [[p[0], p[1]], [p[0], p[1] + 190]], 6, '#7a5a48'); dot(c, p[0], p[1], 5, '#c9b08a'); }
  line(c, l, 2.4, '#e9dcc0'); const cols = ['#e2447a', '#f0b13c', '#3fa7a0', '#7b5bd0', '#ff7a45'];
  for (let k = 0; k < 5; k++) { const i = 1 + k * 2; if (i + 1 >= l.length) break; const p = l[i]; const q = l[i + 1]; const w = sway(k); c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.quadraticCurveTo(q[0] + w * 5, q[1] + 34, q[0] + w * 9, q[1] + 62 + (k % 2) * 16); c.lineTo(p[0] + w * 9 - 3, p[1] + 60 + (k % 2) * 16); c.quadraticCurveTo(p[0] + w * 5, p[1] + 32, p[0], p[1]); c.fillStyle = cols[k]; c.fill(); c.strokeStyle = 'rgba(255,225,150,.8)'; c.lineWidth = 3; c.beginPath(); c.moveTo(q[0] + w * 9, q[1] + 57 + (k % 2) * 16); c.lineTo(p[0] + w * 9 - 3, p[1] + 55 + (k % 2) * 16); c.stroke(); }
}

export function pole(c, [x, y]) {
  line(c, [[x, GROUND + 6], [x, y - 34]], 13, '#8d8698'); line(c, [[x - 3, GROUND + 4], [x - 3, y - 32]], 3, '#b3acbd'); line(c, [[x - 52, y - 24], [x + 52, y - 24]], 8, '#6e6679'); for (const k of [-44, -22, 22, 44]) { box(c, x + k - 4, y - 38, 8, 12, 3, '#e8ddc8'); dot(c, x + k, y - 38, 5, '#c9563c', 3); }
  box(c, x - 27, y - 20, 54, 48, 6, '#77808f'); for (let k = 0; k < 6; k++) { c.fillStyle = '#5d6675'; c.fillRect(x - 22 + k * 8, y - 14, 3.4, 36); } c.save(); c.translate(x, y + 5); c.beginPath(); c.moveTo(0, -13); c.lineTo(13, 9); c.lineTo(-13, 9); c.closePath(); c.fillStyle = '#ffd23f'; c.fill(); c.strokeStyle = '#2a2033'; c.lineWidth = 2; c.lineJoin = 'round'; c.stroke(); line(c, [[1.6, -7], [-2.4, 1], [2.6, 0], [-1, 6]], 2, '#2a2033'); c.restore();
}
export { rr, WIN };

// Who is in each window. Every scene is drawn in a box of 132 × 98 and moves to the song when the light is on.
const TAU = Math.PI * 2;
const SKIN = ['#8a5236', '#a2673f', '#6e3f2a', '#b87a4c'];
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
const box = (c, x, y, w, h, r, f) => { rr(c, x, y, w, h, r); c.fillStyle = f; c.fill(); };
const dot = (c, x, y, r, f, ry = r) => { c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, TAU); c.fillStyle = f; c.fill(); };
const line = (c, pts, w, s) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.lineWidth = w; c.strokeStyle = s; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };
const bob = (b, per = 4, amp = 1) => Math.abs(Math.sin((b / per) * Math.PI)) * amp;
const swing = (b, per = 8) => Math.sin((b / per) * TAU);

/** A person from the waist up. Arms are given by where the hands are. */
function person(c, { x, y, s = 1, skin = SKIN[0], shirt = '#d9573f', hair = '#1f1420', style = 'short', nod = 0, l, r, face = 1, grey = false }) {
  const h = hairOf(hair, grey);
  c.save(); c.translate(x, y); c.scale(s, s);
  if (l) line(c, [[-10, 1], [(-10 + l[0]) / 2 - 5, (1 + l[1]) / 2 + 5], l], 7, shirt);
  c.beginPath(); c.moveTo(-16, 36); c.quadraticCurveTo(-18, 2, -9, -4); c.quadraticCurveTo(0, -8, 9, -4); c.quadraticCurveTo(18, 2, 16, 36); c.closePath(); c.fillStyle = shirt; c.fill();
  if (style === 'bun' || style === 'saree') { c.beginPath(); c.moveTo(-9, -4); c.quadraticCurveTo(4, 10, 15, 34); c.lineTo(3, 36); c.quadraticCurveTo(-4, 12, -14, 2); c.closePath(); c.fillStyle = 'rgba(255,214,120,.85)'; c.fill(); }
  box(c, -4, -11, 8, 9, 3, skin);
  c.save(); c.translate(0, -20 + nod); c.rotate(nod * 0.03 * face);
  if (style === 'plait') { line(c, [[-10, 0], [-14, 12], [-11, 24]], 6, h); line(c, [[10, 0], [14, 12], [11, 24]], 6, h); dot(c, -11, 25, 3, '#ff5d73'); dot(c, 11, 25, 3, '#ff5d73'); }
  if (style === 'bun' || style === 'saree') { dot(c, -11 * face, 3, 6.5, h); dot(c, -13 * face, 8, 3.6, '#fff3e0'); }
  dot(c, 0, 0, 11.5, skin, 12.5);
  if (style !== 'bald') { c.beginPath(); c.moveTo(-12, 0); c.quadraticCurveTo(-14, -15, 0, -15); c.quadraticCurveTo(14, -15, 12, 0); c.quadraticCurveTo(8, -8, 1, -8); c.quadraticCurveTo(-7, -8, -12, 0); c.fillStyle = h; c.fill(); } else { dot(c, -11, 0, 3, h, 5); dot(c, 11, 0, 3, h, 5); }
  c.strokeStyle = '#2a1512'; c.lineWidth = 1.5; c.lineCap = 'round';
  for (const e of [-4.5, 4.5]) { c.beginPath(); c.arc(e + face, 1.5, 2.1, 1.1 * Math.PI, 1.9 * Math.PI); c.stroke(); }
  if (grey) { c.beginPath(); c.moveTo(-6 + face, 6); c.quadraticCurveTo(face, 3, 6 + face, 6); c.quadraticCurveTo(face, 9, -6 + face, 6); c.fillStyle = h; c.fill(); } else { c.beginPath(); c.arc(face, 4.5, 3, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); }
  if (style === 'saree' || style === 'bun' || style === 'plait') dot(c, face, -4, 1.3, '#e0263c');
  c.restore();
  if (r) line(c, [[10, 1], [(10 + r[0]) / 2 + 5, (1 + r[1]) / 2 + 5], r], 7, shirt);
  for (const p of [l, r]) if (p) dot(c, p[0], p[1], 4, skin);
  c.restore();
}
const hairOf = (h, grey) => (grey ? '#e9e4dc' : h);
function note(c, x, y, a, col = '#fff1b8') { c.save(); c.globalAlpha *= a; dot(c, x, y, 3.4, col, 2.6); line(c, [[x + 3, y - 1], [x + 3, y - 12], [x + 8, y - 9]], 1.6, col); c.restore(); }
function notes(c, x, y, b, on, n = 3) { if (!on) return; for (let i = 0; i < n; i++) { const p = ((b / 14) + i / n) % 1; note(c, x + Math.sin(p * 7 + i * 2) * 6 + p * 10, y - p * 36, Math.sin(p * Math.PI)); } }
const table = (c, y, col = '#7a4630') => { box(c, 0, y, 132, 98 - y, 0, col); box(c, 0, y, 132, 4, 0, 'rgba(255,230,180,.35)'); };

export const SCENES = {
  fan(c, on, b) {
    box(c, 16, 66, 104, 9, 4, '#9c5b38'); box(c, 20, 74, 6, 24, 2, '#7a4630'); box(c, 108, 74, 6, 24, 2, '#7a4630'); box(c, 18, 58, 100, 10, 5, '#f2e6cf');
    dot(c, 36, 50, 11, SKIN[1], 10); c.beginPath(); c.arc(33, 47, 11, 0.8 * Math.PI, 1.75 * Math.PI); c.fillStyle = '#21151f'; c.fill(); box(c, 46, 47, 58, 15, 8, '#4a90b8'); line(c, [[60, 50], [66, 34]], 6, SKIN[1]);
    const w = on ? Math.sin(b * 1.7) * 3 : 0; c.beginPath(); c.moveTo(50, 28 + w); c.lineTo(84, 24 - w); c.lineTo(86, 44 + w); c.lineTo(52, 48 - w); c.closePath(); c.fillStyle = '#fff7e4'; c.fill(); for (let i = 0; i < 4; i++) line(c, [[56, 33 + i * 3.6], [80, 30 + i * 3.6]], 1, '#b9a88c');
    line(c, [[66, 0], [66, 9]], 3, '#5b4636'); const a = on ? b * 1.9 : 0.4; for (let k = 0; k < 3; k++) { const x = Math.cos(a + (k * TAU) / 3); c.beginPath(); c.ellipse(66 + x * 21, 11, Math.abs(x) * 20 + 3, 3.2, 0, 0, TAU); c.fillStyle = on ? 'rgba(120,82,58,.72)' : '#6b4a38'; c.fill(); } dot(c, 66, 11, 6, '#c98b4a', 5);
  },
  radio(c, on, b) {
    table(c, 74); person(c, { x: 38, y: 58, s: 1.06, skin: SKIN[0], shirt: '#f4efe2', style: 'bald', grey: true, nod: on ? bob(b, 8, 3) : 4, l: [-15, 22], r: [22, 18] });
    c.save(); c.translate(92, 58); if (on) c.scale(1 + bob(b, 4, 0.025), 1 - bob(b, 4, 0.03)); box(c, -28, -20, 56, 38, 7, '#8b3f2b'); box(c, -24, -16, 28, 30, 4, '#e6c48c'); for (let i = 0; i < 6; i++) line(c, [[-20 + i * 4, -12], [-20 + i * 4, 10]], 1.4, '#a5713e'); box(c, 8, -15, 16, 11, 2, on ? '#ffe28a' : '#4a3a35'); line(c, [[on ? 12 + swing(b, 64) * 3 : 12, -14], [on ? 12 + swing(b, 64) * 3 : 12, -5]], 1.4, '#d23b2f'); dot(c, 12, 5, 4, '#f3d9a4'); dot(c, 21, 5, 3, '#f3d9a4'); c.restore();
    line(c, [[116, 40], [124, 10]], 1.6, '#cfc7bb'); notes(c, 92, 34, b, on);
  },
  cooker(c, on, b) {
    table(c, 76, '#5d6f7e'); person(c, { x: 36, y: 58, skin: SKIN[1], shirt: '#2f8f7f', style: 'bun', nod: on ? bob(b, 8, 2) : 3, l: [-12, 18], r: on ? [24 + swing(b, 8) * 5, 13] : [20, 18] });
    box(c, 60, 68, 28, 9, 3, '#30343c'); box(c, 63, 56, 24, 13, 5, '#d08a4a'); const s = b % 64; const wh = on && s >= 60; const j = on ? Math.sin(b * 6) * (wh ? 2.4 : 1) : 0;
    box(c, 92, 70, 32, 8, 3, '#30343c'); if (on) for (let i = 0; i < 4; i++) dot(c, 98 + i * 7, 71, 2.6, '#5cc8ff', 3.4); box(c, 91, 50, 34, 21, 6, '#c9d2da'); box(c, 95, 53, 5, 15, 2, 'rgba(255,255,255,.6)'); box(c, 90, 46 + j * 0.4, 36, 6, 3, '#9aa6b0'); box(c, 105, 38 + j, 6, 9, 2, '#474d57'); line(c, [[88, 52], [78, 50]], 4, '#30343c');
    if (wh) for (let i = 0; i < 7; i++) { const p = ((b * 0.45) + i / 7) % 1; c.save(); c.globalAlpha *= (1 - p) * 0.85; dot(c, 108 + Math.sin(i * 9 + p * 5) * 9 * p, 36 - p * 40, 4 + p * 11, '#fff'); c.restore(); }
  },
  harmonium(c, on, b) {
    person(c, { x: 60, y: 50, s: 1.05, skin: SKIN[3], shirt: '#e2668a', style: 'plait', nod: on ? bob(b, 8, 2.5) : 3, l: [-18, 26], r: [17 + (on ? swing(b, 4) * 3 : 0), 25] });
    const k = on ? (1 + Math.sin((b / 16) * TAU)) / 2 : 0; c.beginPath(); c.moveTo(26, 78); c.lineTo(32 - k * 13, 58); c.lineTo(38, 60); c.lineTo(38, 82); c.closePath(); c.fillStyle = '#6d2f3b'; c.fill(); for (let i = 1; i < 4; i++) line(c, [[28 + i * 2.6, 78], [32 - k * 13 * (1 - i / 4) + i * 1.4, 60]], 1, '#f1b7a6');
    box(c, 34, 74, 66, 24, 4, '#a2562b'); box(c, 38, 77, 58, 9, 2, '#fff6e6'); for (let i = 0; i < 12; i++) if (![2, 6, 9].includes(i)) box(c, 42 + i * 4.5, 77, 2.4, 5.4, 0.5, '#2a1a1c'); dot(c, 48, 92, 2, '#ffd98c'); dot(c, 60, 92, 2, '#ffd98c'); dot(c, 72, 92, 2, '#ffd98c'); notes(c, 92, 66, b, on, 2);
  },
  tabla(c, on, b) {
    const s = Math.floor(b) % 8; const up = (k) => (on ? Math.max(0, 1 - ((b + k) % 2)) * 9 : 2);
    person(c, { x: 66, y: 46, s: 1.06, skin: SKIN[2], shirt: '#f0a93a', nod: on ? bob(b, 4, 3) : 4, l: [-20, 27 - up(0)], r: [20, 27 - up(1)] });
    for (const [x, w, col] of [[42, 22, '#b9c3cc'], [90, 18, '#9c5b38']]) { c.beginPath(); c.moveTo(x - w * 0.8, 80); c.quadraticCurveTo(x - w * 1.15, 98, x - w * 0.6, 104); c.lineTo(x + w * 0.6, 104); c.quadraticCurveTo(x + w * 1.15, 98, x + w * 0.8, 80); c.fillStyle = col; c.fill(); dot(c, x, 80, w * 0.86, '#f3e2c0', 6.5); dot(c, x + (x < 60 ? 3 : 0), 80, w * 0.36, '#2b2024', 3); }
    if (on && s % 3 === 0) { c.save(); c.globalAlpha *= 1 - (b % 1); c.beginPath(); c.ellipse(s % 2 ? 90 : 42, 78, 24 + (b % 1) * 12, 9, 0, 0, TAU); c.strokeStyle = '#fff1b8'; c.lineWidth = 2; c.stroke(); c.restore(); }
  },
  sitar(c, on, b) {
    c.save(); c.translate(66, 60); c.rotate(-0.62); box(c, -6, -8, 86, 8, 3, '#b0682f'); for (let i = 0; i < 9; i++) line(c, [[14 + i * 6.4, -8], [14 + i * 6.4, 0]], 1.2, '#ffe1a2'); for (let i = 0; i < 4; i++) dot(c, 52 + i * 8, -11, 2.4, '#f7e7c6'); c.restore();
    person(c, { x: 56, y: 52, s: 1.08, skin: SKIN[0], shirt: '#7b4fb0', style: 'saree', nod: on ? bob(b, 8, 2.5) : 3, face: -1, l: [-22 + (on ? swing(b, 3) * 3 : 0), 27], r: [26 + (on ? swing(b, 16) * 5 : 0), -4] });
    dot(c, 34, 84, 20, '#c77a35', 17); dot(c, 34, 84, 14, '#e0994c', 12); if (on) for (let i = 0; i < 3; i++) line(c, [[26, 80 + i * 4], [66 + 40, 40 + i * 1.5 + Math.sin(b * 9 + i) * 1.2]], 0.8, 'rgba(255,240,200,.9)'); notes(c, 100, 40, b, on, 2);
  },
  bell(c, on, b) {
    box(c, 72, 40, 50, 58, 4, '#8a3b2c'); c.beginPath(); c.moveTo(68, 42); c.lineTo(97, 18); c.lineTo(126, 42); c.closePath(); c.fillStyle = '#c96a34'; c.fill(); box(c, 80, 50, 34, 40, 14, '#2a1420'); dot(c, 97, 74, 8, '#f2b437', 10); dot(c, 97, 62, 5, '#f2b437'); for (let i = 0; i < 7; i++) dot(c, 80 + i * 5.6, 50 + Math.sin((i / 6) * Math.PI) * 6, 2.6, i % 2 ? '#ffb02e' : '#ff6b3d');
    const a = on ? swing(b, 8) : 0; person(c, { x: 38, y: 58, skin: SKIN[1], shirt: '#d6344a', style: 'bun', nod: 2, l: [-13 + a * 5, 2 - Math.abs(a) * 3], r: [22 + a * 5, 12] });
    c.save(); c.translate(24 + a * 5, 54); c.rotate(a * 0.6); c.beginPath(); c.moveTo(-7, 14); c.quadraticCurveTo(-6, 2, 0, 1); c.quadraticCurveTo(6, 2, 7, 14); c.closePath(); c.fillStyle = '#ffcf5a'; c.fill(); c.restore(); dot(c, 61 + a * 5, 74, 11, '#e6b04a', 3.6); for (const x of [-5, 0, 5]) dot(c, 61 + a * 5 + x, 68 - (on ? Math.sin(b * 5 + x) : 0), 2, '#fff2a8', 4);
  },
  sewing(c, on, b) {
    table(c, 76); person(c, { x: 42, y: 58, skin: SKIN[2], shirt: '#7aa65a', grey: true, nod: on ? 5 + bob(b, 2, 1) : 5, l: [-6, 23], r: [22, 21] }); const t = on ? b * 1.5 : 0;
    box(c, 66, 70, 50, 7, 2, '#20242d'); box(c, 94, 46, 15, 26, 4, '#20242d'); box(c, 66, 44, 42, 11, 5, '#20242d'); box(c, 66, 50, 10, 13, 3, '#20242d'); line(c, [[71, 62], [71, 68 + (on ? Math.sin(b * Math.PI) * 3 : 0)]], 2, '#dfe6ee'); line(c, [[78, 49], [92, 49]], 1.6, '#e2b34d'); c.beginPath(); c.arc(114, 52, 11, 0, TAU); c.lineWidth = 4; c.strokeStyle = '#aeb7c2'; c.stroke(); for (let k = 0; k < 3; k++) line(c, [[114, 52], [114 + Math.cos(t + (k * TAU) / 3) * 10, 52 + Math.sin(t + (k * TAU) / 3) * 10]], 2, '#aeb7c2');
    c.beginPath(); c.moveTo(50, 78); c.quadraticCurveTo(62, 68, 74, 75); c.lineTo(80, 98); c.lineTo(34, 98); c.closePath(); c.fillStyle = '#ff7f9c'; c.fill(); for (let i = 0; i < 4; i++) dot(c, 46 + i * 9, 88 - (i % 2) * 5, 2, '#fff0c9');
  },
  game(c, on, b) {
    box(c, 0, 72, 132, 26, 6, '#4d6fae'); box(c, 84, 56, 44, 22, 9, '#f5ead6'); person(c, { x: 60, y: 52, s: 1.08, skin: SKIN[3], shirt: '#3fb3c4', nod: 6 + (on ? bob(b, 4, 1.5) : 0), l: [-9, 25], r: [9, 25] });
    const cols = ['#7dffb0', '#7ad0ff', '#ffe07a', '#ff9ad5']; const col = on ? cols[Math.floor(b / 2) % 4] : '#38405c'; box(c, 44, 70, 34, 18, 5, '#e84a5f'); box(c, 51, 73, 20, 12, 2, col); if (on) { c.save(); c.globalAlpha *= 0.22; dot(c, 61, 46, 24, col, 30); c.restore(); for (let i = 0; i < 3; i++) { const p = ((b / 8) + i / 3) % 1; c.save(); c.globalAlpha *= 1 - p; box(c, 38 + i * 22 + p * 6, 60 - p * 38, 5, 5, 0, cols[i]); c.restore(); } }
  },
  pump(c, on, b) {
    box(c, 0, 82, 132, 16, 0, '#6f7f8c'); const j = on ? Math.sin(b * Math.PI) * 1.3 : 0; box(c, 74, 60 + j, 40, 24, 8, '#3f6fb0'); for (let i = 0; i < 5; i++) line(c, [[82 + i * 6, 62 + j], [82 + i * 6, 81 + j]], 1.6, '#2c4f82'); box(c, 66, 66 + j, 10, 12, 3, '#9fb1c4'); box(c, 78, 84, 32, 4, 2, '#2a3344'); line(c, [[68, 68], [58, 60], [58, 30], [30, 30], [30, 42]], 6, '#c3ccd4');
    if (on) { c.beginPath(); c.moveTo(27, 44); c.lineTo(33, 44); c.lineTo(34 + Math.sin(b * 3), 72); c.lineTo(26 + Math.sin(b * 3 + 1), 72); c.closePath(); c.fillStyle = 'rgba(150,220,255,.95)'; c.fill(); } c.beginPath(); c.moveTo(14, 70); c.quadraticCurveTo(8, 90, 20, 94); c.lineTo(42, 94); c.quadraticCurveTo(54, 90, 46, 70); c.closePath(); c.fillStyle = '#d58a3e'; c.fill(); dot(c, 30, 70, 16, on ? '#9fe0ff' : '#5a3a26', 4); person(c, { x: 102, y: 42, s: 0.84, skin: SKIN[1], shirt: '#f2f2ea', nod: on ? bob(b, 4, 2) : 3, l: [-19, 14], r: [14, 20] });
  },
  carrom(c, on, b) {
    person(c, { x: 28, y: 50, s: 0.95, skin: SKIN[2], shirt: '#e2553d', nod: on ? bob(b, 8, 3) : 3, r: [20, 22] }); person(c, { x: 104, y: 50, s: 0.95, skin: SKIN[3], shirt: '#5a8f3e', style: 'short', nod: on ? bob(b + 4, 8, 3) : 3, face: -1, l: [-20, 22] });
    c.beginPath(); c.moveTo(32, 70); c.lineTo(100, 70); c.lineTo(118, 95); c.lineTo(14, 95); c.closePath(); c.fillStyle = '#7a3f22'; c.fill(); c.beginPath(); c.moveTo(37, 73); c.lineTo(95, 73); c.lineTo(109, 91); c.lineTo(23, 91); c.closePath(); c.fillStyle = '#efc27c'; c.fill(); c.beginPath(); c.ellipse(66, 81, 12, 4.4, 0, 0, TAU); c.strokeStyle = '#b3402f'; c.lineWidth = 1.2; c.stroke();
    const p = on ? Math.min(1, ((b + 4) % 8) / 1.6) : 0; dot(c, 36 + p * 28, 86 - p * 5, 5, '#fff8ea', 2.6); for (let i = 0; i < 5; i++) dot(c, 66 + (i - 2) * 5 + (p === 1 ? 0 : p) * (i - 2) * 7, 81 + ((i * 7) % 5) - 2, 3.4, i % 2 ? '#2b2024' : '#d8892f', 1.9);
  },
  mixie(c, on, b) {
    table(c, 76, '#a85c4a'); const j = on ? Math.sin(b * 9) * 1.2 : 0; person(c, { x: 42, y: 58, skin: SKIN[1], shirt: '#547bc4', nod: 3 + j, l: [-12, 21], r: [34 + j, -4] }); box(c, 76 + j, 62, 38, 16, 6, '#f3efe6'); dot(c, 95 + j, 70, 4, '#d23b2f'); box(c, 80 + j, 38, 30, 26, 5, 'rgba(210,235,240,.75)'); const lv = on ? 48 + Math.sin(b * 4) * 3 : 54; box(c, 82 + j, lv, 26, 64 - lv, 3, '#ff8f3f'); box(c, 78 + j, 33, 34, 7, 3, '#34383f'); if (on) for (let i = 0; i < 3; i++) dot(c, 88 + i * 7 + j, 54 + Math.sin(b * 5 + i * 2) * 4, 2, '#ffd48a');
  },
  tumblers(c, on, b) {
    table(c, 78, '#6b8c93'); person(c, { x: 40, y: 56, skin: SKIN[0], shirt: '#c04f8f', style: 'saree', nod: on ? bob(b, 8, 2) : 3, l: [-4 + (on ? swing(b, 4) * 6 : 0), 24], r: [15 + (on ? swing(b + 2, 4) * 5 : 0), 24] }); dot(c, 48, 82, 26, '#9db6bd', 6); for (let i = 0; i < 5; i++) dot(c, 34 + i * 7, 81 + (i % 2) * 2, 3, '#f4ffff');
    const hit = on ? [2, 5, 10, 13].findIndex((q) => (b % 16) >= q && (b % 16) < q + 1.4) : -1; for (let i = 0; i < 4; i++) { const x = 84 + (i % 2) * 22; const y = 78 - Math.floor(i / 2) * 22; c.beginPath(); c.moveTo(x - 9, y - 20); c.lineTo(x + 9, y - 20); c.lineTo(x + 7, y); c.lineTo(x - 7, y); c.closePath(); c.fillStyle = hit === i ? '#ffffff' : '#c7d3da'; c.fill(); box(c, x - 5, y - 18, 3, 15, 1, 'rgba(255,255,255,.8)'); if (hit === i) for (let k = 0; k < 4; k++) line(c, [[x + Math.cos(k * 1.57 + 0.8) * 13, y - 10 + Math.sin(k * 1.57 + 0.8) * 13], [x + Math.cos(k * 1.57 + 0.8) * 18, y - 10 + Math.sin(k * 1.57 + 0.8) * 18]], 2, '#fff6c8'); }
  },
  music(c, on, b) {
    person(c, { x: 30, y: 54, skin: SKIN[3], shirt: '#f0b13c', style: 'bun', nod: on ? swing(b, 32) * 2 + 2 : 3, r: [28, 20] }); const r = on ? swing(b, 32) * 0.05 : 0; c.save(); c.translate(88, 92); c.rotate(r); box(c, -34, -26, 68, 24, 6, '#c57a45'); for (let i = 0; i < 6; i++) box(c, -28 + i * 11, -24, 3, 20, 1, '#8d4e29'); dot(c, -14, -28, 8, SKIN[1]); box(c, -8, -32, 36, 10, 5, '#a6d8e8'); c.restore();
    line(c, [[88, 0], [88, 14]], 1.4, '#7a5a48'); for (let k = 0; k < 4; k++) { const a = (on ? b / 9 : 0.5) + (k * TAU) / 4; const x = 88 + Math.cos(a) * 25; line(c, [[88, 14], [x, 17 + Math.sin(a) * 3], [x, 30 + Math.sin(a) * 3]], 1.2, '#7a5a48'); c.save(); c.translate(x, 34 + Math.sin(a) * 3); if (k % 2) { c.beginPath(); for (let i = 0; i < 10; i++) { const q = (i * Math.PI) / 5 - Math.PI / 2; const R = i % 2 ? 3 : 7; c.lineTo(Math.cos(q) * R, Math.sin(q) * R); } c.closePath(); c.fillStyle = '#ffd94f'; c.fill(); } else dot(c, 0, 0, 6, k ? '#ff7f9c' : '#77c7ff'); c.restore(); }
  },
  dancer(c, on, b) {
    box(c, 0, 88, 132, 10, 0, '#9c5b38'); const q = on ? Math.floor(b / 4) % 4 : 0; const h = on ? bob(b, 4, 5) : 0; const side = q % 2 ? 1 : -1; c.save(); c.translate(66, 50 - h); c.scale(side, 1);
    line(c, [[-3, 18], [-14, 30], [-10, 39 + h]], 8, '#e8b04a'); line(c, [[3, 18], [18, 26], [22, 38 + h - (on ? 6 * bob(b, 8, 1) : 0)]], 8, '#e8b04a'); c.beginPath(); for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.12 + 0.76 * (i / 8)); c.lineTo(Math.cos(a) * 17, 12 + Math.sin(a) * 17); } c.lineTo(0, 10); c.closePath(); c.fillStyle = '#ffcf5a'; c.fill();
    person(c, { x: 0, y: 0, s: 0.86, skin: SKIN[1], shirt: '#c92f56', style: 'bun', nod: on ? swing(b, 8) : 1, l: q < 2 ? [-28, -8] : [-20, -30], r: q < 2 ? [20, -32] : [28, -4] }); c.restore(); for (const x of [-10, 22]) for (let i = 0; i < 3; i++) dot(c, 66 + side * x + (i - 1) * 3.4, 88, 1.8, '#ffe28a');
  },
  snore(c, on, b) {
    box(c, 6, 70, 120, 28, 7, '#6b4a86'); box(c, 8, 58, 34, 18, 8, '#f5ead6'); const p = (b % 32) / 32; const up = Math.sin(Math.min(1, p * 1.7) * Math.PI) * 9; dot(c, 30, 54, 13, SKIN[2], 12); c.beginPath(); c.arc(27, 51, 13, 0.75 * Math.PI, 1.6 * Math.PI); c.fillStyle = '#c9c4bd'; c.fill(); c.beginPath(); c.moveTo(34, 58); c.quadraticCurveTo(42, 54, 45, 59); c.quadraticCurveTo(40, 62, 34, 58); c.fillStyle = '#e9e4dc'; c.fill(); c.beginPath(); c.moveTo(42, 74); c.quadraticCurveTo(66, 36 - up, 96, 66); c.lineTo(122, 70); c.lineTo(122, 78); c.lineTo(42, 78); c.closePath(); c.fillStyle = '#fff6e6'; c.fill(); for (let i = 0; i < 3; i++) line(c, [[62 + i * 14, 52 - up * 0.7 + i * 6], [60 + i * 14, 76]], 1, '#cdbfa8');
    for (let i = 0; i < 3; i++) { const z = (b / 32 + i / 3) % 1; c.save(); c.globalAlpha *= Math.sin(z * Math.PI); const s = 5 + z * 6; const x = 48 + z * 36; const y = 40 - z * 30; line(c, [[x, y], [x + s, y], [x, y + s], [x + s, y + s]], 2.4, on ? '#fff1b8' : '#a9b3e0'); c.restore(); }
  },
  tv(c, on, b) {
    const s = b % 128; const hot = on && ((s >= 56 && s < 64) || s >= 120 || s < 4); box(c, 34, 8, 64, 42, 5, '#23262e'); box(c, 38, 12, 56, 34, 2, on ? (hot ? '#ff6b6b' : ['#7ac7ff', '#8fe0c0', '#ffd98c'][Math.floor(b / 16) % 3]) : '#1a2036'); if (on) { const z = hot ? 1.5 : 1; c.save(); rr(c, 38, 12, 56, 34, 2); c.clip(); dot(c, 66, 30, 10 * z, '#5a3423', 11 * z); c.beginPath(); c.arc(66, 28, 11 * z, Math.PI, TAU); c.fillStyle = '#1d1218'; c.fill(); dot(c, 62, 30, 1.6 * z, '#fff'); dot(c, 70, 30, 1.6 * z, '#fff'); dot(c, 66, 36 * (hot ? 1.04 : 1), hot ? 4 : 2, '#2a0f12', hot ? 5 : 1); c.restore(); }
    for (const [x, col, r] of [[24, '#2a1a22', 11], [52, '#3a2430', 13], [82, '#e4dcd0', 12], [108, '#2a1a22', 10]]) { const n = on ? (hot ? -4 : bob(b + x, 8, 1.5)) : 2; dot(c, x, 68 + n, r, col, r * 1.05); box(c, x - r - 3, 76 + n, r * 2 + 6, 30, 9, { 24: '#d9573f', 52: '#7b4fb0', 82: '#f4efe2', 108: '#3f9f88' }[x]); } box(c, 0, 86, 132, 12, 6, '#8a5a3c');
  },
};
export { box, dot, line, rr };

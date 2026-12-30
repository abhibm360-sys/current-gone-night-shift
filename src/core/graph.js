// The street as a graph. Node 0 is the transformer, then the windows, then the junctions the player can move.
// A wire carries current only while it touches no other wire, no wet tree and no washing line.
// The size of the street. An upright phone gets a narrow street with taller houses; everybody who imports these sees the change.
export let W = 1280;
export let H = 800;
export let GROUND = 716;
/** Highest free place for junctions, down to just above the roofs. */
export let LOW = 386;
export let tall = false;
export function frame(upright) { tall = !!upright; [W, H, GROUND, LOW] = tall ? [760, 1330, 1240, 790] : [1280, 800, 716, 386]; return tall; }
export const SHOP = 104;
export const FLOOR = 134;
export const WIN = { w: 132, h: 98 };
const SEG = 12;

export const winBox = (house, floor) => ({
  x: house.x + house.w / 2 - WIN.w / 2,
  y: GROUND - SHOP - (floor + 1) * FLOOR + 22,
  w: WIN.w,
  h: WIN.h,
});
/** The small meter beside each window, where its wire ends. */
export function hook(house, win) {
  const b = winBox(house, win.f);
  return [win.side < 0 ? b.x - 17 : b.x + b.w + 17, b.y + 14];
}

/** A hanging wire as a polyline. Longer wires sag more. */
export function curve(a, b, out = []) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const sag = 8 + Math.hypot(dx, dy) * 0.055;
  for (let i = 0; i <= SEG; i++) {
    const t = i / SEG;
    out[i] = [a[0] + dx * t, a[1] + dy * t + sag * 4 * t * (1 - t)];
  }
  out.length = SEG + 1;
  return out;
}

function segHit(p, q, r, s) {
  const d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]);
  if (Math.abs(d) < 1e-9) return null;
  const t = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d;
  const u = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
}
const box = (c) => { let a = 1e9; let b = 1e9; let d = -1e9; let e = -1e9; for (const [x, y] of c) { if (x < a) a = x; if (y < b) b = y; if (x > d) d = x; if (y > e) e = y; } return [a, b, d, e]; };
const apart = (a, b) => a[2] < b[0] || b[2] < a[0] || a[3] < b[1] || b[3] < a[1];
export function curvesMeet(c1, c2, b1 = box(c1), b2 = box(c2)) {
  if (apart(b1, b2)) return null;
  for (let i = 1; i < c1.length; i++) for (let j = 1; j < c2.length; j++) { const h = segHit(c1[i - 1], c1[i], c2[j - 1], c2[j]); if (h) return h; }
  return null;
}
function inTree(c, t) {
  let best = null;
  let d = t.r;
  for (let i = 1; i < c.length; i++) {
    const [x1, y1] = c[i - 1];
    const dx = c[i][0] - x1;
    const dy = c[i][1] - y1;
    const k = Math.max(0, Math.min(1, ((t.x - x1) * dx + (t.y - y1) * dy) / (dx * dx + dy * dy || 1)));
    const e = Math.hypot(x1 + dx * k - t.x, y1 + dy * k - t.y);
    if (e < d) { d = e; best = [x1 + dx * k, y1 + dy * k]; }
  }
  return best;
}

export class Street {
  constructor(level) {
    this.level = level;
    this.wins = level.wins.map((w) => ({ ...w, at: hook(level.houses[w.h], w) }));
    this.nw = this.wins.length;
    this.pos = [level.src.slice(), ...this.wins.map((w) => w.at.slice()), ...level.start.map((p) => p.slice())];
    this.edges = level.edges;
    this.trees = level.trees || [];
    this.lines = (level.lines || []).map((l) => curve([l[0], l[1]], [l[2], l[3]]));
    this.first = 1 + this.nw;
    this.tape = new Set(level.tape || []); // wires in rubber: they touch whatever they like
    this.check();
  }

  isJunction(n) { return n >= this.first; }

  /** Recompute every touch and where the current reaches. */
  check() {
    const { pos, edges } = this;
    const c = edges.map(([a, b]) => curve(pos[a], pos[b]));
    const bx = c.map(box);
    const bad = new Uint8Array(edges.length);
    const hits = [];
    for (let i = 0; i < edges.length; i++) {
      const [a, b] = edges[i];
      if (this.tape.has(i)) continue;
      for (let j = i + 1; j < edges.length; j++) {
        const [p, q] = edges[j];
        if (this.tape.has(j)) continue;
        if (a === p || a === q || b === p || b === q) continue; // same joint: they are tied together there
        const at = curvesMeet(c[i], c[j], bx[i], bx[j]);
        if (at) { bad[i] = 1; bad[j] = 1; hits.push({ key: i * 1000 + j, at, kind: 'wire' }); }
      }
      this.lines.forEach((l, k) => { const at = curvesMeet(c[i], l, bx[i]); if (at) { bad[i] = 1; hits.push({ key: 900000 + i * 100 + k, at, kind: 'line', k }); } });
      this.trees.forEach((t, k) => { const at = inTree(c[i], t); if (at) { bad[i] = 1; hits.push({ key: 800000 + i * 100 + k, at, kind: 'tree', k }); } });
    }
    this.curves = c;
    this.bad = bad;
    this.hits = hits;
    // current flows out from the transformer
    const depth = new Array(pos.length).fill(-1);
    depth[0] = 0;
    const flow = new Int8Array(edges.length); // 1: a→b, -1: b→a
    const queue = [0];
    while (queue.length) {
      const n = queue.shift();
      edges.forEach(([a, b], i) => {
        if (bad[i] || (a !== n && b !== n)) return;
        const m = a === n ? b : a;
        if (depth[m] < 0) { depth[m] = depth[n] + 1; if (!(m >= 1 && m <= this.nw)) queue.push(m); }
        if (!flow[i]) flow[i] = a === n ? 1 : -1;
      });
    }
    this.depth = depth;
    this.flow = flow;
    this.lit = this.wins.map((_, k) => depth[k + 1] >= 0);
    this.done = this.lit.every(Boolean);
    return this;
  }

  move(n, x, y) {
    if (!this.isJunction(n)) return;
    this.pos[n][0] = Math.max(34, Math.min(W - 34, x));
    this.pos[n][1] = Math.max(34, Math.min(GROUND - 26, y));
    this.check();
  }

  /** The junction that would help most: used for the gentle hint. */
  knot() {
    const count = new Map();
    this.edges.forEach(([a, b], i) => { if (this.bad[i]) for (const n of [a, b]) if (this.isJunction(n)) count.set(n, (count.get(n) || 0) + 1); });
    let best = -1; let most = 0;
    for (const [n, k] of count) if (k > most) { most = k; best = n; }
    return best;
  }
}

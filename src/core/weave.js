// Finds streets that have an answer. Used once for the ten evenings (tools/make-levels.mjs) and in the browser for tonight's street.
import { Street, hook, curve, curvesMeet, W, LOW, tall } from './graph.js';

export function dice(seed) { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const round = (a) => a.map((q) => q.map((v) => Math.round(v)));

/** One attempt at a clean street: free places, then wires that do not touch. */
export function wire(p, rnd) {
  const wins = p.wins.map(([hh, f, side, who]) => ({ h: hh, f, side, who }));
  const hooks = wins.map((w) => hook(p.houses[w.h], w));
  const fixed = [p.src, ...hooks];
  const js = [];
  for (let tries = 0; js.length < p.j && tries < 900; tries++) {
    const q = tall ? [64 + rnd() * (W - 128), 100 + rnd() * (LOW - 100)] : [70 + rnd() * (W - 140), 70 + rnd() * LOW];
    if ([...fixed, ...js].some((o) => dist(o, q) < 104)) continue;
    if ((p.trees || []).some((t) => Math.hypot(t.x - q[0], t.y - q[1]) < t.r + 34)) continue;
    js.push(q);
  }
  if (js.length < p.j) return null;
  const pos = [...fixed, ...js];
  const nw = wins.length; const N = pos.length;
  const cand = [];
  for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) {
    const wa = a >= 1 && a <= nw; const wb = b >= 1 && b <= nw;
    if (wa && wb) continue;
    if (a === 0 && wb) continue; // every window hangs on a junction
    cand.push([a, b, dist(pos[a], pos[b]) * (0.7 + rnd() * 0.7)]);
  }
  cand.sort((x, y) => x[2] - y[2]);
  const up = [...Array(N).keys()];
  const find = (x) => (up[x] === x ? x : (up[x] = find(up[x])));
  const deg = new Array(N).fill(0);
  const edges = []; const curves = [];
  const probe = (a, b) => {
    const wa = b >= 1 && b <= nw; const wA = a >= 1 && a <= nw;
    if ((wA && deg[a]) || (wa && deg[b])) return false;
    if ((a === 0 && deg[0] >= 3) || deg[a] >= 4 || deg[b] >= 4) return false;
    if (dist(pos[a], pos[b]) > 560) return false;
    const c = curve(pos[a], pos[b]);
    for (let i = 0; i < edges.length; i++) { const [p1, q1] = edges[i]; if (p1 === a || p1 === b || q1 === a || q1 === b) { const n = p1 === a || q1 === a ? a : b; const m = p1 === n ? q1 : p1; const o = n === a ? b : a; const ang = Math.abs(Math.atan2(pos[m][1] - pos[n][1], pos[m][0] - pos[n][0]) - Math.atan2(pos[o][1] - pos[n][1], pos[o][0] - pos[n][0])); if (Math.min(ang, 2 * Math.PI - ang) < 0.3) return false; continue; } if (curvesMeet(c, curves[i])) return false; }
    for (const l of p.lines || []) if (curvesMeet(c, curve([l[0], l[1]], [l[2], l[3]]))) return false;
    for (const t of p.trees || []) for (const q of c) if (Math.hypot(q[0] - t.x, q[1] - t.y) < t.r + 12) return false;
    for (let k = 1; k < N; k++) if (k !== a && k !== b) for (const q of c) if (dist(q, pos[k]) < 26) return false; // keep clear of other joints
    return c;
  };
  const add = (a, b, c) => { edges.push([a, b]); curves.push(c); deg[a]++; deg[b]++; up[find(a)] = find(b); };
  for (const [a, b] of cand) { if (find(a) === find(b)) continue; const c = probe(a, b); if (c) add(a, b, c); }
  if (new Set([...Array(N).keys()].map(find)).size > 1) return null;
  let more = p.extra;
  for (const [a, b] of cand) { if (!more) break; if ((a >= 1 && a <= nw) || (b >= 1 && b <= nw) || edges.some((e) => e[0] === a && e[1] === b)) continue; const c = probe(a, b); if (c) { add(a, b, c); more--; } }
  for (let k = nw + 1; k < N; k++) if (deg[k] < 2) return null;
  return { wins, hooks, sol: js, edges };
}

/** Where the storm left the boxes. */
export function tangle(p, w, base, rnd) {
  const st = [];
  for (let t = 0; st.length < p.j && t < 400; t++) {
    const q = tall ? [110 + rnd() * (W - 220), 170 + rnd() * 540] : [210 + rnd() * (W - 420), 90 + rnd() * 330];
    if ([p.src, ...w.hooks, ...st].some((o) => dist(o, q) < 78)) continue;
    if ((p.trees || []).some((tr) => Math.hypot(tr.x - q[0], tr.y - q[1]) < tr.r + 24)) continue;
    st.push(q);
  }
  if (st.length < p.j) return null;
  const lv = { ...base, start: round(st) }; const g = new Street(lv); const n = g.hits.length;
  if (g.lit.some(Boolean) || n < p.clash[0] || n > p.clash[1]) return null;
  return { lv, n };
}

const LOOKS = [ // house heights from left to right, the gap the pole stands in, and what is in the way
  { f: [2, 1, 2, 1, 2], src: 2, tree: 3 }, { f: [1, 2, 1, 2, 2], src: 3, line: [1, 2] }, { f: [2, 2, 1, 1, 2], src: 1, tree: 2 }, { f: [2, 1, 1, 2, 1], src: 2, line: [2, 3] }, { f: [1, 2, 2, 1, 2], src: 0 }, { f: [2, 2, 1, 2, 2], src: 3, tree: 1 }, { f: [2, 1, 2, 2, 1], src: 1, line: [3, 4] },
];
const TUNE = ['radio', 'sitar', 'music']; const BEAT = ['tabla', 'pump', 'fan', 'carrom']; const REST = ['cooker', 'harmonium', 'bell', 'sewing', 'game', 'mixie', 'tumblers', 'dancer', 'snore', 'tv'];
const SHOPS = ['tea', 'tailor', 'radio', 'books', 'cycle', 'carrom'];

/** The street for one day. The same day gives everybody the same street. */
export function streetOf(day) {
  const seed = [...day].reduce((a, ch) => Math.imul(a ^ ch.charCodeAt(0), 16777619), 2166136261);
  for (let round0 = 0; round0 < 60; round0++) {
    const rnd = dice(seed + round0 * 7919); const take = (list, n) => { const l = list.slice(); const o = []; while (o.length < n && l.length) o.push(l.splice(Math.floor(rnd() * l.length), 1)[0]); return o; };
    const look = LOOKS[Math.floor(rnd() * LOOKS.length)]; const shops = take(SHOPS, 5); const styles = take([0, 1, 2, 3, 4, 5, 6], 5);
    const houses = look.f.map((f, i) => ({ x: 14 + i * 254, w: 232, f, style: styles[i], shop: shops[i] })); const gap = (k) => 257 + k * 254;
    const n = 6 + Math.floor(rnd() * 3); const spots = take(houses.flatMap((h, i) => Array.from({ length: h.f }, (_, f) => [i, f])), n).sort((a, b) => a[0] - b[0] || b[1] - a[1]); if (spots.length < 6) continue;
    const who = take([...take(TUNE, 1), ...take(BEAT, 2), ...take(REST, spots.length - 3)], spots.length);
    const p = { j: spots.length - 1 + Math.floor(rnd() * 2), extra: 2 + Math.floor(rnd() * 2), src: [gap(look.src), 84], houses, wins: spots.map(([h, f], i) => [h, f, rnd() < 0.5 ? -1 : 1, who[i]]), clash: [10, 40] };
    if (look.tree !== undefined && rnd() < 0.7) p.trees = [{ x: gap(look.tree), y: 262, r: 60 }]; if (look.line && rnd() < 0.8) p.lines = [[gap(look.line[0]), 318, gap(look.line[1]), 318]];
    for (let k = 0; k < 90; k++) {
      const w = wire(p, rnd); if (!w) continue;
      const base = { name: "Tonight's street", song: Math.floor(rnd() * 3), src: p.src, houses, trees: p.trees, lines: p.lines, wins: w.wins, edges: w.edges, sol: round(w.sol) }; const clean = new Street({ ...base, start: base.sol }); if (!clean.done || clean.hits.length) continue;
      for (let q = 0; q < 30; q++) { const t = tangle(p, w, base, rnd); if (t) return t.lv; }
    }
  }
  return null;
}

// The depot, open between two shifts at home: what a lineman can buy, what it costs, and what it does to a street.
import { Street } from './graph.js';

export const GOODS = [
  { id: 'over', name: 'Overtime', text: (n) => `${n * 5} more seconds`, max: 6, base: 20, grow: 1.85 },
  { id: 'pay', name: 'Better pay', text: (n) => `₹${n + 1} for every home`, max: 5, base: 30, grow: 2.35 },
  { id: 'mate', name: 'Helper', text: (n) => `${n === 1 ? 'One box is' : `${n} boxes are`} right when you come`, max: 3, base: 45, grow: 4 },
  { id: 'tape', name: 'Rubber tape', text: (n) => `${n === 1 ? 'One wire' : `${n} wires`} may touch the others`, max: 3, base: 70, grow: 3.7 },
  { id: 'fuse', name: 'Spare fuse', text: (n) => `${n === 1 ? '1 second' : `${n} seconds`} back for every street`, max: 3, base: 110, grow: 3.8 },
  { id: 'kin', name: 'Neighbours', text: (n) => `${n} more ${n === 1 ? 'home' : 'homes'} for every street`, max: 4, base: 90, grow: 2.8 },
];
const KEY = 'night-shift/depot'; const whole = (v, top) => (Number.isInteger(v) && v >= 0 ? Math.min(v, top) : 0);

export class Depot {
  constructor(store) {
    this.store = store; let o = null; try { o = JSON.parse(store?.getItem(KEY) || 'null'); } catch { /* damaged: start new */ }
    this.coins = whole(o?.coins, 1e7); this.shifts = whole(o?.shifts, 1e6); this.towns = whole(o?.towns, 1e6); this.lv = Object.fromEntries(GOODS.map((g) => [g.id, whole(o?.lv?.[g.id], g.max)]));
  }
  save() { try { this.store?.setItem(KEY, JSON.stringify({ coins: this.coins, shifts: this.shifts, towns: this.towns, lv: this.lv })); } catch { /* full or forbidden: goes on in memory */ } }
  price(id) { const g = GOODS.find((q) => q.id === id); return this.lv[id] >= g.max ? Infinity : Math.round(g.base * g.grow ** this.lv[id]); }
  can(id) { return this.coins >= this.price(id); }
  buy(id) { if (!this.can(id)) return false; this.coins -= this.price(id); this.lv[id]++; this.save(); return true; }
  /** The wages of a shift. */
  earn(homes) { const n = homes * (1 + this.lv.pay); this.coins += n; this.shifts++; this.save(); return n; }
  get seconds() { return this.lv.over * 5; }
  clear() { this.coins = this.shifts = this.towns = 0; for (const g of GOODS) this.lv[g.id] = 0; this.save(); }
}

/** The street as the helper left it: some boxes in their place, some wires in rubber. There is always something left to do. */
export function prepare(level, { mate = 0, tape = 0 } = {}) {
  let start = level.start.map((p) => p.slice()); let taped = [];
  const look = (s, t) => new Street({ ...level, start: s, tape: t }); const open = (q) => !q.done && q.lit.filter(Boolean).length <= q.nw / 2;
  for (let n = 0; n < mate && start.length - n > 2; n++) { // the box in the thickest knot first
    const q = look(start, taped); const busy = (i) => q.edges.reduce((k, [a, b], e) => k + (q.bad[e] && (a === q.first + i || b === q.first + i) ? 1 : 0), 0);
    const order = start.map((p, i) => i).filter((i) => start[i][0] !== level.sol[i][0] || start[i][1] !== level.sol[i][1]).sort((a, b) => busy(b) - busy(a)); const i = order.find((k) => { const t = look(start.map((p, m) => (m === k ? level.sol[k].slice() : p)), taped); return open(t) && t.hits.length <= q.hits.length; }); if (i === undefined) break; start = start.map((p, m) => (m === i ? level.sol[i].slice() : p));
  }
  for (let n = 0; n < tape; n++) { // the wire with the most sparks
    const q = look(start, taped); const count = q.edges.map((_, e) => q.hits.filter((h) => h.kind === 'wire' && (Math.floor(h.key / 1000) === e || h.key % 1000 === e)).length);
    const e = count.map((_, k) => k).filter((k) => !taped.includes(k) && count[k]).sort((a, b) => count[b] - count[a]).find((k) => open(look(start, [...taped, k]))); if (e === undefined) break; taped = [...taped, e];
  }
  return { ...level, start, tape: taped, helped: start.map((p, i) => p[0] === level.sol[i][0] && p[1] === level.sol[i][1]) };
}

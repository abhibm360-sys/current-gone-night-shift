// Everything that happened at the booth today. The only real data is one row per player; the rest is computed from the rows,
// so the list, the town and the number of homes can never disagree. Nothing leaves this browser.
import { better } from './shift.js';

export const TOWN = 1000; // homes in one town; the second screen shows them
export const BOARD = 10;
const BLOCKS = 12; // names over the roofs: more would hide the houses
const KEY = 'night-shift/1';
const RUDE = ['ASS', 'CUM', 'FAG', 'FUC', 'FUK', 'FUX', 'JEW', 'KKK', 'KYS', 'NIG', 'SEX', 'TIT', 'WTF', 'COK', 'DIK', 'GAY', 'NZI', 'SHT', 'PUS', 'VAG', 'CNT', 'DIE'];

/** The three letters a player typed, fit for a big screen. */
export function clean(name) { const n = String(name ?? '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3); return !n || RUDE.includes(n) ? 'YOU' : n; }

const count = (v) => Number.isInteger(v) && v >= 0 && v < 1e5;
const good = (r) => Array.isArray(r) && r.length === 4 && typeof r[0] === 'string' && r.slice(1).every(count);
const entry = (r, i) => ({ name: r[0], homes: r[1], streets: r[2], moves: r[3], n: i + 1 });

export class Day {
  /** @param store something like localStorage; when it is missing, full or damaged the day goes on in memory */
  constructor(store, date, rows = null) {
    this.store = store; this.date = date; this.list = [];
    this.take(rows ?? this.read()); this.compute();
  }
  read() { try { const o = JSON.parse(this.store?.getItem(KEY) || 'null'); return o?.date === this.date && Array.isArray(o.rows) ? o.rows : []; } catch { return []; } }
  take(rows) { this.list = rows.filter(good).map(([name, ...n]) => [clean(name), ...n]); }
  save() { try { this.store?.setItem(KEY, JSON.stringify({ date: this.date, rows: this.list })); } catch { /* full or forbidden: the day goes on */ } }
  /** Once per change, because the screens ask for these in every picture. */
  compute() {
    this.players = this.list.length; this.homes = this.list.reduce((s, r) => s + r[1], 0);
    this.ranked = this.list.map(entry).sort((a, b) => better(a, b) || a.n - b.n); this.board = this.ranked.slice(0, BOARD);
    const start = Math.floor(this.homes / TOWN) * TOWN; let before = this.homes; this.blocks = [];
    for (let i = this.list.length - 1; i >= 0 && before > start && this.blocks.length < BLOCKS; i--) { const [name, n] = this.list[i]; const from = Math.max(start, before - n); if (n) this.blocks.push({ name, from: from - start, homes: before - from }); before -= n; }
  }
  rows() { return this.list.map((r) => r.slice()); }
  /** The place a result would get. Whoever was there first stays in front on a tie. */
  placeOf(result) { const i = this.ranked.findIndex((e) => better(result, e) < 0); return (i < 0 ? this.ranked.length : i) + 1; }
  /** Whoever stands right in front of that place, or null. */
  above(result) { return this.ranked[this.placeOf(result) - 2] ?? null; }
  add(name, { homes, streets, moves }) { const place = this.placeOf({ homes, streets, moves }); this.list.push([clean(name), homes, streets, moves]); this.compute(); this.save(); return place; }
  clear() { this.list = []; this.compute(); this.save(); }
  csv() { return `player,name,homes,streets,moves\n${this.list.map((r, i) => `${i + 1},${r.join(',')}\n`).join('')}`; }
}

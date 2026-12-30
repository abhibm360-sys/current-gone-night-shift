// The streets of one night, from small to large. The same day gives everybody the same night shift.
import { Street, tall } from './graph.js';
import { dice, round, wire, tangle } from './weave.js';

/** Homes in the first, second, third … street. After the last one it stays at the largest size. */
export const HOMES = [2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8];
/** Crossings a street of that size starts with: enough to look like a mess, never so many that nobody dares. */
const CLASH = { 2: [2, 6], 3: [4, 11], 4: [6, 16], 5: [9, 22], 6: [11, 28], 7: [14, 36], 8: [18, 44] };
const LOOKS = [[2, 1, 2, 1, 2], [1, 2, 1, 2, 2], [2, 2, 1, 1, 2], [2, 1, 1, 2, 1], [1, 2, 2, 1, 2], [2, 2, 1, 2, 2], [2, 1, 2, 2, 1]];
const UPRIGHT = [[3, 2, 3], [2, 3, 3], [3, 3, 2], [3, 2, 3], [2, 3, 3]]; // an upright phone: three houses side by side, up to three floors
const TUNE = ['radio', 'sitar', 'music']; const BEAT = ['tabla', 'pump', 'fan', 'carrom']; const REST = ['cooker', 'harmonium', 'bell', 'sewing', 'game', 'mixie', 'tumblers', 'dancer', 'snore', 'tv'];
const SHOPS = ['tea', 'tailor', 'radio', 'books', 'cycle', 'carrom'];
const seedOf = (text) => [...text].reduce((a, ch) => Math.imul(a ^ ch.charCodeAt(0), 16777619), 2166136261);

/** Street number k (from 0) of the night that belongs to a day. */
export function streetAt(day, k) {
  const homes = HOMES[Math.min(k, HOMES.length - 1)]; const seed = seedOf(`${day}/${k}${tall ? '/upright' : ''}`);
  for (let round0 = 0; round0 < 200; round0++) {
    const rnd = dice(seed + round0 * 7919); const take = (list, n) => { const l = list.slice(); const o = []; while (o.length < n && l.length) o.push(l.splice(Math.floor(rnd() * l.length), 1)[0]); return o; };
    const looks = tall ? UPRIGHT : LOOKS; const look = looks[Math.floor(rnd() * looks.length)]; const shops = take(SHOPS, 5); const styles = take([0, 1, 2, 3, 4, 5, 6], 5);
    const houses = look.map((f, i) => ({ x: 14 + i * (tall ? 250 : 254), w: 232, f, style: styles[i], shop: shops[i] }));
    const spots = take(houses.flatMap((h, i) => Array.from({ length: h.f }, (_, f) => [i, f])), homes).sort((a, b) => a[0] - b[0] || b[1] - a[1]); if (spots.length < homes) continue;
    const who = homes < 4 ? take([...take(BEAT, 1), ...take(TUNE, 1), ...take(REST, 1)], homes) : take([...take(TUNE, 1), ...take(BEAT, 2), ...take(REST, homes - 3)], homes);
    const p = { j: homes === 2 ? 2 : homes === 3 ? 3 : homes - 1 + Math.floor(rnd() * 2), extra: homes < 4 ? 0 : 1 + Math.floor(rnd() * 2), src: tall ? [255 + Math.floor(rnd() * 2) * 250, 118] : [257 + Math.floor(rnd() * 4) * 254, 84], houses, wins: spots.map(([h, f], i) => [h, f, rnd() < 0.5 ? -1 : 1, who[i]]), clash: CLASH[homes] };
    for (let t = 0; t < 60; t++) {
      const w = wire(p, rnd); if (!w) continue;
      const base = { name: `Street ${k + 1}`, song: k % 3, src: p.src, houses, wins: w.wins, edges: w.edges, sol: round(w.sol) }; const clean = new Street({ ...base, start: base.sol }); if (!clean.done || clean.hits.length) continue;
      for (let q = 0; q < 30; q++) { const g = tangle(p, w, base, rnd); if (g) return g.lv; }
    }
  }
  return null;
}

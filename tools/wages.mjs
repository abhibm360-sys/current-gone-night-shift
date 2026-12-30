// How many shifts until the whole town has light? Three kinds of players, who buy whatever they can afford first.
import { Depot, GOODS, prepare } from '../src/core/depot.js'; import { streetAt } from '../src/core/rota.js'; import { frame } from '../src/core/graph.js'; import { dice } from '../src/core/weave.js';
frame(true); const cache = new Map(); const at = (s, k) => { const q = `${s % 6}/${k}`; if (!cache.has(q)) cache.set(q, streetAt(`sim ${s % 6}`, k)); return cache.get(q); };
for (const [who, look, move] of [['quick', 0.6, 0.85], ['usual', 1, 1.35], ['slow', 1.6, 2.2]]) for (const plan of ['cheap', 'thoughtful']) {
  const d = new Depot(null); const rnd = dice(7); let town = 0; const log = []; let minutes = 0;
  while (town < 1000 && d.shifts < 200) {
    let left = 60 + d.seconds; let homes = 0; for (let k = 0; k < 300 && left > 0; k++) { const L = prepare(at(d.shifts, Math.min(k, 13)), d.lv); const todo = L.helped.filter((q) => !q).length; const ease = 1 - 0.13 * L.tape.length; const t = look + todo * move * ease * (0.8 + rnd() * 0.5); if (t > left) { homes += Math.floor(L.wins.length * (left / t) * 0.6); left = 0; break; } left -= t; homes += L.wins.length + d.lv.kin; left += d.lv.fuse; minutes += (t + 1) / 60; if (homes > 900) break; }
    const got = d.earn(homes); town += homes; const bought = []; for (;;) { const can = GOODS.filter((g) => d.can(g.id)); if (!can.length) break; const g = can.sort((a, b) => (plan === 'cheap' ? d.price(a.id) - d.price(b.id) : (['pay', 'mate', 'kin', 'fuse', 'tape', 'over'].indexOf(a.id) - ['pay', 'mate', 'kin', 'fuse', 'tape', 'over'].indexOf(b.id))))[0]; d.buy(g.id); bought.push(g.id); } log.push(`${homes}${bought.length ? `[${bought.join(' ')}]` : ''}`);
  }
  console.log(who.padEnd(6), plan.padEnd(10), 'shifts', d.shifts, 'minutes', minutes.toFixed(0), '\n   ', log.join(' '), '\n    left:', GOODS.map((g) => `${g.id} ${d.lv[g.id]}/${g.max}`).join(' '), 'coins', d.coins);
}

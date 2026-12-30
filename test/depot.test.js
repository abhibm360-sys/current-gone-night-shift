import test from 'node:test';
import assert from 'node:assert/strict';
import { Depot, GOODS, prepare } from '../src/core/depot.js';
import { Street, frame } from '../src/core/graph.js';
import { streetAt } from '../src/core/rota.js';

const memory = (text = null) => ({ text, getItem() { return this.text; }, setItem(_, v) { this.text = v; } });

test('wages come in, goods go out, and everything survives a restart', () => {
  const s = memory(); const d = new Depot(s); assert.equal(d.earn(20), 20); assert.equal(d.coins, 20); assert.ok(d.buy('over')); assert.equal(d.coins, 0); assert.equal(d.seconds, 5); assert.ok(!d.buy('over')); assert.ok(!d.buy('nothing of the kind'.slice(0, 0) || 'pay'));
  d.earn(30); assert.ok(d.buy('pay')); assert.equal(d.earn(10), 20); const e = new Depot(s); assert.deepEqual([e.coins, e.shifts, e.lv.over, e.lv.pay], [20, 3, 1, 1]); e.clear(); assert.equal(new Depot(s).coins, 0);
});
test('every shelf has an end, and every step costs more than the last', () => {
  for (const g of GOODS) { const d = new Depot(null); d.coins = 1e7; let last = 0; for (let n = 0; n < g.max; n++) { const p = d.price(g.id); assert.ok(p > last, g.id); last = p; assert.ok(g.text(n + 1).length < 40); assert.ok(d.buy(g.id)); } assert.equal(d.price(g.id), Infinity); assert.ok(!d.buy(g.id)); }
});
test('a damaged record starts new instead of breaking the game', () => { for (const t of ['', 'x', 'null', '[]', '{"coins":-5}', '{"coins":"9","lv":5}', '{"coins":1e999}', '{"lv":{"over":99,"pay":-1,"mate":1.5}}']) { const d = new Depot(memory(t)); assert.equal(d.coins, 0, t); assert.ok(d.lv.over <= 6 && d.lv.pay === 0 && d.lv.mate === 0); } });
test('helper and tape make a street easier and never do the work', () => {
  for (const tall of [false, true]) { frame(tall); try { for (let day = 0; day < 12; day++) for (let k = 0; k < 14; k++) { const L = streetAt(`2027-02-${10 + day}`, k); const before = new Street(L).hits.length; for (const lv of [{ mate: 1 }, { tape: 2 }, { mate: 3, tape: 3 }]) {
    const P = prepare(L, lv); const q = new Street(P); assert.ok(!q.done, `${day} ${k}`); assert.ok(q.lit.filter(Boolean).length <= q.nw / 2); assert.ok(q.hits.length <= before); assert.ok(P.tape.length <= (lv.tape || 0)); assert.equal(new Set(P.tape).size, P.tape.length); assert.ok(new Street({ ...P, start: P.sol }).done); assert.ok(P.helped.some((v) => !v)); } assert.deepEqual(L.start, streetAt(`2027-02-${10 + day}`, k).start, 'the street itself is not touched'); } } finally { frame(false); } }
});

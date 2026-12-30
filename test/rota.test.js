import test from 'node:test';
import assert from 'node:assert/strict';
import { Street, frame, W, LOW } from '../src/core/graph.js';
import { streetAt, HOMES } from '../src/core/rota.js';

const day = (i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);

test('every street of every night starts dark and tangled, and has an answer', () => {
  for (let d = 0; d < 60; d++) for (let k = 0; k < HOMES.length + 2; k++) {
    const L = streetAt(day(d), k); assert.ok(L, `${day(d)} ${k}`); assert.equal(L.wins.length, HOMES[Math.min(k, HOMES.length - 1)]);
    const a = new Street(L); assert.ok(!a.lit.some(Boolean)); assert.ok(a.hits.length >= 2);
    const b = new Street({ ...L, start: L.sol }); assert.ok(b.done); assert.equal(b.hits.length, 0);
    assert.equal(new Set(L.wins.map((w) => w.who)).size, L.wins.length, 'nobody lives there twice');
  }
});
test('the same day gives everybody the same shift, another day another one', () => {
  assert.deepEqual(streetAt('2027-01-13', 4), streetAt('2027-01-13', 4));
  assert.notDeepEqual(streetAt('2027-01-13', 4), streetAt('2027-01-14', 4));
});
test('an upright phone gets streets of its own: narrow, with an answer, every box inside the picture', () => {
  const wide = streetAt('2027-01-13', 4); frame(true); try {
    assert.notDeepEqual(streetAt('2027-01-13', 4), wide); let slow = 0;
    for (let d = 0; d < 40; d++) for (let k = 0; k < HOMES.length + 2; k++) {
      const t = performance.now(); const L = streetAt(day(d), k); slow = Math.max(slow, performance.now() - t); assert.ok(L, `${day(d)} ${k}`); assert.equal(L.houses.length, 3); assert.equal(L.wins.length, HOMES[Math.min(k, HOMES.length - 1)]);
      for (const [x, y] of [...L.sol, ...L.start]) assert.ok(x > 30 && x < W - 30 && y > 60 && y <= LOW + 1, `${x} ${y}`);
      assert.ok(!new Street(L).lit.some(Boolean)); assert.ok(new Street({ ...L, start: L.sol }).done);
    }
    assert.ok(slow < 400, `slowest street ${slow.toFixed(0)} ms`);
  } finally { frame(false); }
});

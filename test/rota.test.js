import test from 'node:test';
import assert from 'node:assert/strict';
import { Street } from '../src/core/graph.js';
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

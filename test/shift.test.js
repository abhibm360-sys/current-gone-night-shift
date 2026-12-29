import test from 'node:test';
import assert from 'node:assert/strict';
import { Shift, SHIFT, WALK, better } from '../src/core/shift.js';

const copy = (s) => JSON.parse(JSON.stringify(s));
/** Repairs the present street in a given time with a given number of moves, and walks on. */
const street = (s, seconds, moves, next, look = 0) => { s.tick(look); s.grab(); s.tick(seconds - look); for (let i = 0; i < moves; i++) s.drop(50); s.lit(s.here); assert.ok(s.finish()); assert.equal(s.tick(WALK), 'next'); s.arrive(next); };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

test('a full shift that ends in the fourth street with some homes lit', () => {
  const s = new Shift(); s.begin(2); street(s, 5, 2, 3, 1); street(s, 10, 4, 3, 2); street(s, 15, 3, 4, 3);
  assert.equal(s.homes, 8); s.tick(2); s.grab(); s.drop(80); s.lit(3); assert.equal(s.homes, 11); assert.equal(s.tick(58), 'over');
  const r = s.result(); assert.equal(s.left, 0); assert.equal(s.phase, 'over'); assert.equal(r.homes, 11); assert.equal(r.streets, 3); assert.equal(r.moves, 10); near(r.look, 2); near(r.fastest, 5); near(r.pace, (11 / SHIFT) * 60);
});
test('the homes of a finished street are counted once, also during the walk', () => {
  const s = new Shift(); s.begin(4); s.lit(4); assert.equal(s.homes, 4); s.finish(); assert.equal(s.homes, 4); s.tick(WALK); assert.equal(s.homes, 4); s.arrive(5); assert.equal(s.homes, 4);
});
test('the work clock stands still during the walk, however long a frame takes', () => {
  const s = new Shift(); s.begin(2); s.tick(10); s.lit(2); s.finish(); assert.equal(s.tick(5), 'next'); assert.equal(s.left, SHIFT - 10); s.arrive(3); assert.equal(s.left, SHIFT - 10);
});
test('over and next come exactly once', () => {
  const s = new Shift(); s.begin(2); s.lit(2); s.finish(); assert.equal(s.tick(WALK / 2), null); assert.equal(s.tick(WALK), 'next'); assert.equal(s.tick(WALK), null); assert.equal(s.phase, 'walk');
  s.arrive(3); assert.equal(s.tick(1000), 'over'); assert.equal(s.tick(1000), null); assert.equal(s.left, 0);
});
test('a street is finished only when every home is lit', () => { const s = new Shift(); s.begin(3); s.lit(2); assert.equal(s.finish(), false); assert.equal(s.phase, 'work'); s.lit(3); assert.equal(s.finish(), true); });
test('a touch without movement is no move, and only the first grab ends the look', () => {
  const s = new Shift(); s.begin(3); s.tick(1); s.grab(); s.drop(6); assert.equal(s.moves, 0); s.tick(4); s.grab(); s.drop(6.1); assert.equal(s.moves, 1); near(s.result().look, 1);
});
test('a light that goes out again no longer counts', () => { const s = new Shift(); s.begin(5); s.lit(4); s.lit(1); assert.equal(s.homes, 1); });
test('calls in the wrong phase change nothing', () => {
  const phases = {
    ready: [() => new Shift(), ['grab', 'drop', 'lit', 'finish', 'arrive']],
    work: [() => { const s = new Shift(); s.begin(3); return s; }, ['begin', 'arrive', 'finish']],
    walk: [() => { const s = new Shift(); s.begin(3); s.lit(3); s.finish(); return s; }, ['begin', 'grab', 'drop', 'lit', 'finish', 'arrive']],
    there: [() => { const s = new Shift(); s.begin(3); s.lit(3); s.finish(); s.tick(9); return s; }, ['begin', 'grab', 'drop', 'lit', 'finish']],
    over: [() => { const s = new Shift(); s.begin(3); s.lit(1); s.tick(99); return s; }, ['begin', 'grab', 'drop', 'lit', 'finish', 'arrive']],
  };
  for (const [name, [make, calls]] of Object.entries(phases)) for (const call of calls) { const s = make(); const before = copy(s); s[call](50); assert.deepEqual(copy(s), before, `${call} in ${name}`); }
});
test('a shift in which nothing happened has a result without NaN', () => { for (const s of [new Shift(), (() => { const q = new Shift(); q.begin(2); q.tick(99); return q; })()]) { const r = s.result(); for (const k of ['homes', 'streets', 'moves', 'look', 'pace']) assert.equal(r[k], 0, k); assert.equal(r.fastest, null); assert.match(r.tip, /^Start with/); } });
test('every tip can be reached', () => {
  const tip = (moves, look) => { const s = new Shift(); s.begin(5); street(s, 8, moves, 5, look); return s.result().tip; };
  assert.match(tip(13, 1), /again and again/); assert.match(tip(5, 3), /^You think first/); assert.match(tip(9, 0.2), /^You grab at once/); assert.match(tip(5, 1), /^Clean work/); assert.match(tip(9, 1), /^Clean work/);
});
test('the list of the day: more homes, then fewer moves, then more streets', () => {
  const r = (homes, moves, streets) => ({ homes, moves, streets }); const list = [r(10, 5, 1), r(10, 2, 1), r(10, 2, 2), r(15, 9, 1), r(5, 1, 1), r(10, 5, 1)];
  assert.deepEqual(list.sort(better).map((q) => [q.homes, q.moves, q.streets]), [[15, 9, 1], [10, 2, 2], [10, 2, 1], [10, 5, 1], [10, 5, 1], [5, 1, 1]]); assert.equal(better(r(1, 1, 1), r(1, 1, 1)), 0);
});

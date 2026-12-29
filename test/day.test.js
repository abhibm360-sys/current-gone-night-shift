import test from 'node:test';
import assert from 'node:assert/strict';
import { Day, TOWN, BOARD, clean } from '../src/core/day.js';

const D = '2027-01-13'; const r = (homes, moves = 5, streets = 1) => ({ homes, moves, streets });
const memory = (text = null) => ({ text, getItem() { return this.text; }, setItem(_, v) { this.text = v; } });
const record = (rows, date = D) => memory(JSON.stringify({ date, rows }));

test('the board: better shifts first, whoever was earlier wins a tie, ten at most', () => {
  const d = new Day(null, D); [['ONE', r(10)], ['TWO', r(10, 5, 2)], ['TRE', r(5)], ['FOR', r(10)], ['FIV', r(10, 4)]].forEach((q) => d.add(...q)); assert.deepEqual(d.board.map((e) => e.name), ['FIV', 'TWO', 'ONE', 'FOR', 'TRE']); assert.deepEqual(d.board.map((e) => e.n), [5, 2, 1, 4, 3]);
  for (let i = 0; i < 20; i++) d.add('MNY', r(3)); assert.equal(d.board.length, BOARD); assert.equal(d.players, 25); assert.equal(d.homes, 45 + 60);
});
test('the place that is promised is the place that is given, and the one above stands right in front', () => {
  const d = new Day(null, D); let seed = 5; const next = (n) => { seed = (seed * 16807) % 2147483647; return seed % n; };
  for (let i = 0; i < 200; i++) {
    const q = r(next(12), next(6), next(3)); const place = d.placeOf(q); const above = d.above(q); assert.equal(d.add('ABC', q), place); const at = d.ranked.findIndex((e) => e.n === d.players); assert.equal(at + 1, place); assert.deepEqual(above, at ? d.ranked[at - 1] : null);
  }
});
test('blocks: the newest first, twelve at most, nobody without a home', () => {
  const d = new Day(null, D); d.add('AAA', r(10)); d.add('BBB', r(0)); d.add('CCC', r(7)); assert.deepEqual(d.blocks, [{ name: 'CCC', from: 10, homes: 7 }, { name: 'AAA', from: 0, homes: 10 }]); for (let i = 0; i < 20; i++) d.add('DDD', r(2)); assert.equal(d.blocks.length, 12);
});
test('blocks: a player who fills a town and begins the next one is shown with the part in the new town', () => {
  const d = new Day(null, D); d.add('OLD', r(TOWN - 40)); d.add('MID', r(60)); d.add('NEW', r(5)); assert.deepEqual(d.blocks, [{ name: 'NEW', from: 20, homes: 5 }, { name: 'MID', from: 0, homes: 20 }]);
  const e = new Day(null, D); e.add('ALL', r(TOWN)); assert.deepEqual(e.blocks, []); e.add('NXT', r(3)); assert.deepEqual(e.blocks, [{ name: 'NXT', from: 0, homes: 3 }]);
});
test('a copy of the rows is a copy, and a second screen can be built from it', () => { const d = new Day(null, D); d.add('AAA', r(10)); const rows = d.rows(); const e = new Day(null, D, rows); rows[0][1] = 99; assert.equal(d.homes, 10); assert.equal(e.homes, 10); assert.deepEqual(e.board, d.board); });
test('the day survives a restart and ends at midnight', () => { const s = memory(); const d = new Day(s, D); d.add('AAA', r(10)); d.add('BBB', r(4)); assert.deepEqual(new Day(s, D).rows(), d.rows()); assert.equal(new Day(s, '2027-01-14').players, 0); d.clear(); assert.equal(new Day(s, D).players, 0); });
test('storage that throws', () => { const no = () => { throw new Error('no'); }; const d = new Day({ getItem: no, setItem: no }, D); d.add('AAA', r(10)); assert.equal(d.homes, 10); d.clear(); assert.equal(d.players, 0); });
test('damaged records lose the damaged rows and nothing else', () => {
  for (const text of ['', 'no json', 'null', '[]', '5', '{"date":"2027-01-13"}', '{"date":"2027-01-13","rows":"x"}', '{"date":"2027-01-13","rows":{"0":1}}']) assert.equal(new Day(memory(text), D).players, 0, text);
  for (const bad of ['1', 'null', '[]', '["AAA",1,1]', '["AAA",-1,1,1]', '["AAA",1,-1,1]', '["AAA",1,1,"1"]', '["AAA",1e999,1,1]', '["AAA",1.5,1,1]', '[7,1,1,1]', '["AAA",1,1,1,1]', '["AAA",9000000,1,1]']) assert.deepEqual(new Day(memory(`{"date":"${D}","rows":[["AAA",3,1,1],${bad},["BBB",4,1,1]]}`), D).rows(), [['AAA', 3, 1, 1], ['BBB', 4, 1, 1]], bad);
  assert.equal(new Day(record([['<img src=x>', 3, 1, 1]]), D).rows()[0][0], 'IMG');
});
test('names', () => { for (const [a, b] of [['abi', 'ABI'], ['', 'YOU'], [null, 'YOU'], [undefined, 'YOU'], [7, 'YOU'], ['a1b2c3', 'ABC'], ['ass', 'YOU'], ['s.e.x', 'YOU'], ['Jo', 'JO'], ['LONGER', 'LON']]) assert.equal(clean(a), b, String(a)); });
test('the file for the organisers', () => { const d = new Day(null, D); assert.equal(d.csv(), 'player,name,homes,streets,moves\n'); d.add('AAA', r(10, 5, 2)); d.add('', r(0, 0, 0)); assert.equal(d.csv(), 'player,name,homes,streets,moves\n1,AAA,10,2,5\n2,YOU,0,0,0\n'); });
test('three thousand players: the screens can ask in every picture', () => { const d = new Day(null, D, Array.from({ length: 3000 }, (_, i) => ['AAA', i % 30, 2, i % 9])); const t = performance.now(); let n = 0; for (let i = 0; i < 1000; i++) n += d.players + d.homes + d.board.length + d.blocks.length; assert.ok(n > 0); assert.ok(performance.now() - t < 200); });

import test from 'node:test';
import assert from 'node:assert/strict';
import { Shift, SHIFT, WALK, better } from '../src/core/shift.js';

test('a full shift: three streets finished, the clock runs out in the fourth', () => {
    const shift = new Shift();
    shift.begin(10);
    shift.lit(10);
    shift.finish(); // 1
    shift.tick(WALK);
    shift.arrive(5);
    shift.lit(5);
    shift.finish(); // 2
    shift.tick(WALK);
    shift.arrive(8);
    shift.lit(8);
    shift.finish(); // 3
    shift.tick(WALK);
    shift.arrive(4);
    shift.tick(90); // Should end
    assert.strictEqual(shift.phase, 'over');
    assert.strictEqual(shift.streets, 3);
    assert.strictEqual(shift.homes, 23); // 10+5+8
  });

  it('during the walk, homes does not count the lit homes of the finished street', () => {
    const shift = new Shift();
    shift.begin(10);
    shift.lit(10);
    shift.finish(); // phase 'walk'
    assert.strictEqual(shift.homes, 10);
  });

  it('drop() only counts moves in work phase', () => {
    const shift = new Shift();
    shift.begin(10);
    shift.lit(10);
    shift.finish(); // phase 'walk'
    shift.drop(10);
    assert.strictEqual(shift.moves, 0);
  });

  it('arrive() does not work before next is returned', () => {
    const shift = new Shift();
    shift.begin(10);
    shift.lit(10);
    shift.finish(); // phase 'walk'
    shift.arrive(5); // should be ignored
    assert.strictEqual(shift.phase, 'walk');
    assert.strictEqual(shift.currentTotal, 10); // Still old total
  });

  it('arrive() works after next is returned', () => {
    const shift = new Shift();
    shift.begin(10);
    shift.lit(10);
    shift.finish(); // phase 'walk'
    shift.tick(1); // triggers 'next'
    shift.arrive(5); // should work
    assert.strictEqual(shift.phase, 'work');
    assert.strictEqual(shift.currentTotal, 5);
  });

  it('the work clock stands still during the walk', () => {
    const shift = new Shift();
    shift.begin(10);
    shift.tick(10);
    assert.strictEqual(shift.left, 80);
    shift.lit(10);
    shift.finish();
    shift.tick(5); // walk
    assert.strictEqual(shift.left, 80);
  });

  it('over and next come exactly once', () => {
    const shift = new Shift();
    shift.begin(10);
    assert.strictEqual(shift.tick(100), 'over'); // Once
    assert.strictEqual(shift.tick(10), null); // Again null

    const shift2 = new Shift();
    shift2.begin(10);
    shift2.lit(10);
    shift2.finish(); // walk
    assert.strictEqual(shift2.tick(1), 'next'); // First call returns next
    assert.strictEqual(shift2.tick(1), null); // Second call returns null
  });

  it('a dt of 1000 in work ends the shift', () => {
    const shift = new Shift();
    shift.begin(10);
    shift.tick(1000);
    assert.strictEqual(shift.left, 0);
    assert.strictEqual(shift.phase, 'over');
  });

  it('finish is refused when not every home is lit or wrong phase', () => {
    const shift = new Shift();
    assert.strictEqual(shift.finish(), false); // ready
    shift.begin(10);
    shift.lit(5);
    assert.strictEqual(shift.finish(), false); // not all lit
    shift.lit(10);
    shift.finish();
    assert.strictEqual(shift.finish(), false); // walk
    shift.phase = 'over';
    assert.strictEqual(shift.finish(), false);
  });

  it('a grab without movement is no move', () => {
    const shift = new Shift();
    shift.begin(10);
    shift.grab();
    shift.drop(1);
    assert.strictEqual(shift.moves, 0);
    shift.drop(10);
    assert.strictEqual(shift.moves, 1);
  });

  it('lights that go out again no longer count in homes', () => {
    const shift = new Shift();
    shift.begin(10);
    shift.lit(5);
    assert.strictEqual(shift.homes, 5);
    shift.lit(2);
    assert.strictEqual(shift.homes, 2);
  });

  it('calls in the wrong phase change nothing', () => {
    const shift = new Shift();
    const copy = JSON.parse(JSON.stringify(shift));
    shift.grab();
    shift.arrive(10);
    shift.lit(10);
    // Deep comparison
    assert.deepStrictEqual(JSON.parse(JSON.stringify(shift)), copy);
  });

  it('result on a fresh Shift does not throw', () => {
    const shift = new Shift();
    const res = shift.result();
    assert.strictEqual(isNaN(res.homes), false);
    assert.strictEqual(isNaN(res.streets), false);
    assert.strictEqual(isNaN(res.moves), false);
    assert.strictEqual(isNaN(res.look), false);
    assert.strictEqual(isNaN(res.pace), false);
  });

  it('each of the five tips can be reached', () => {
    // 1. no streets finished
    const s1 = new Shift();
    assert.ok(s1.result().tip.includes('Start with the box'));
    
    // 2. moves/streets > 2.4 * homes/streets
    const s2 = new Shift();
    s2.begin(10);
    s2.grab();
    for(let i=0; i<30; i++) s2.drop(10);
    s2.lit(10);
    s2.finish();
    assert.ok(s2.result().tip.includes('You moved the same boxes'));

    // 3. look > 2.5
    const s3 = new Shift();
    s3.begin(10);
    s3.tick(3);
    s3.grab();
    s3.lit(10);
    s3.finish();
    assert.ok(s3.result().tip.includes('You think first'));

    // 4. look < 0.5 and moves/homes > 1.6
    const s4 = new Shift();
    s4.begin(10);
    s4.grab();
    for(let i=0; i<17; i++) s4.drop(10);
    s4.lit(10);
    s4.finish();
    assert.ok(s4.result().tip.includes('You grab at once'));
    
    // 5. Clean work
    const s5 = new Shift();
    s5.begin(10);
    s5.grab();
    s5.lit(10);
    s5.finish();
    assert.ok(s5.result().tip.includes('Clean work'));
  });

  it('better: sorts a list of six results correctly', () => {
    const list = [
      { homes: 10, moves: 5, streets: 1 },
      { homes: 10, moves: 2, streets: 1 }, // better (fewer moves)
      { homes: 10, moves: 2, streets: 2 }, // better (more streets)
      { homes: 15, moves: 5, streets: 1 }, // better (more homes)
      { homes: 10, moves: 5, streets: 1 }, // tie
      { homes: 5, moves: 5, streets: 1 },
    ];
    list.sort(better);
    assert.strictEqual(list[0].homes, 15);
    assert.strictEqual(list[1].homes, 10);
    assert.strictEqual(list[1].streets, 2);
    assert.strictEqual(list[2].homes, 10);
    assert.strictEqual(list[2].moves, 2);
    assert.strictEqual(list[3].homes, 10);
    assert.strictEqual(list[4].homes, 10);
    assert.strictEqual(list[5].homes, 5);
  });
});

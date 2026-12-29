import { describe, it } from 'node:test';
import assert from 'node:assert';
import { skills } from '../src/core/skills.js';

describe('skills', () => {
  it('empty shift', () => {
    const res = { look: 0, homes: 0, moves: 0, pace: 0 };
    const s = skills(res);
    assert.strictEqual(s.Eye.score, 0);
    assert.strictEqual(s.Plan.score, 0);
    assert.strictEqual(s.Hand.score, 0);
  });

  it('Eye line', () => {
    assert.strictEqual(skills({ look: 0.5 }).Eye.score, 100);
    assert.strictEqual(skills({ look: 4 }).Eye.score, 10);
    assert.strictEqual(skills({ look: 2.25 }).Eye.score, 55); // Middle
  });

  it('Plan line', () => {
    // 0.7 moves/homes => 100
    // 3 moves/homes => 10
    // moves/homes = moves/10
    assert.strictEqual(skills({ homes: 10, moves: 7 }).Plan.score, 100);
    assert.strictEqual(skills({ homes: 10, moves: 30 }).Plan.score, 10);
    assert.strictEqual(skills({ homes: 10, moves: 18.5 }).Plan.score, 55); // Middle (0.7+3)/2 = 1.85
  });

  it('Hand line', () => {
    // 24+ homes/min => 100
    // 0 homes/min => 0
    assert.strictEqual(skills({ pace: 24 }).Hand.score, 100);
    assert.strictEqual(skills({ pace: 0 }).Hand.score, 0);
    assert.strictEqual(skills({ pace: 12 }).Hand.score, 50); // Middle
  });
});

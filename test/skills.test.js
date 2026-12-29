import test from 'node:test';
import assert from 'node:assert/strict';
import { skills } from '../src/core/skills.js';
import { Shift } from '../src/core/shift.js';

const base = { homes: 10, moves: 10, look: 1, pace: 10 }; const score = (k, change) => skills({ ...base, ...change })[k].score;
test('names and order', () => assert.deepEqual(skills(base).map((s) => s.name), ['Eye', 'Plan', 'Hand']));
test('Eye: half a second is perfect, four seconds are slow', () => assert.deepEqual([0, 0.5, 2.25, 4, 60].map((look) => score(0, { look })), [100, 100, 55, 10, 10]));
test('Plan: moves for one home', () => assert.deepEqual([0, 7, 18.5, 30, 300].map((moves) => score(1, { moves })), [100, 100, 55, 10, 10]));
test('Hand: homes per minute', () => assert.deepEqual([0, 12, 24, 90].map((pace) => score(2, { pace })), [0, 50, 100, 100]));
test('a shift in which nothing happened', () => assert.deepEqual(skills(new Shift().result()).map((s) => s.score), [0, 0, 0]));

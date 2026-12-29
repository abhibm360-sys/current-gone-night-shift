import { describe, it } from 'node:test';
import assert from 'node:assert';
import { Day, TOWN } from '../src/core/day.js';

describe('Day', () => {
  it('order and ties of the board', () => {
    const day = new Day(null, '2027-01-13');
    day.add('A', { homes: 10, streets: 1, moves: 5 });
    day.add('B', { homes: 10, streets: 2, moves: 5 }); // B better than A
    day.add('C', { homes: 5, streets: 1, moves: 1 });
    const board = day.board;
    assert.strictEqual(board[0].name, 'B');
    assert.strictEqual(board[1].name, 'A');
    assert.strictEqual(board[2].name, 'C');
  });

  it('blocks at the edge of a town', () => {
    const day = new Day(null, '2027-01-13');
    // Town is 1500
    day.add('A', { homes: 1400, streets: 1, moves: 1 });
    day.add('B', { homes: 200, streets: 1, moves: 1 }); // Crosses town boundary
    
    // A: homes 0-1399
    // B: homes 1400-1599. Town 0 is 0-1499. Town 1 starts at 1500.
    // Blocks should show part of B in town 1: from 0, homes 100.
    
    const blocks = day.blocks;
    assert.strictEqual(blocks.length, 1);
    assert.strictEqual(blocks[0].name, 'B');
    assert.strictEqual(blocks[0].homes, 100);
    assert.strictEqual(blocks[0].from, 0);
  });

  it('placeOf and above agree with add', () => {
    const day = new Day(null, '2027-01-13');
    day.add('A', { homes: 10, streets: 1, moves: 5 });
    const res = { homes: 20, streets: 1, moves: 5 };
    day.add('B', res);
    assert.strictEqual(day.placeOf(res), 1);
    assert.strictEqual(day.above(res), null);
    
    const resA = { homes: 10, streets: 1, moves: 5 };
    assert.strictEqual(day.placeOf(resA), 2);
    assert.strictEqual(day.above(resA).name, 'B');
  });

  it('a copy of rows is a copy', () => {
    const day = new Day(null, '2027-01-13');
    day.add('A', { homes: 10, streets: 1, moves: 5 });
    const rows = day.rows();
    rows[0][1] = 0;
    assert.strictEqual(day.rows()[0][1], 10);
  });

  it('a store that throws on read and on write', () => {
    const throwingStore = {
        getItem: () => { throw new Error('read error'); },
        setItem: () => { throw new Error('write error'); },
        removeItem: () => { throw new Error('remove error'); }
    };
    const day = new Day(throwingStore, '2027-01-13');
    day.add('A', { homes: 10, streets: 1, moves: 5 });
    assert.strictEqual(day.players, 1);
  });

  it('eight kinds of damaged records', () => {
    const damaged = [
        'not json',
        JSON.stringify({date: '2027-01-13', rows: 'not array'}),
        JSON.stringify({date: '2027-01-13', rows: [1, 2, 3]}), // wrong shape
        JSON.stringify({date: '2027-01-13', rows: [['A', -1, 1, 1]]}), // negative homes
        JSON.stringify({date: '2027-01-13', rows: [['A', 1, -1, 1]]}), // negative streets
        JSON.stringify({date: '2027-01-13', rows: [['A', 1, 1, -1]]}), // negative moves
        JSON.stringify({date: '2027-01-13', rows: [['A', 1, 1, '1']]}), // wrong type
    ];
    for (const data of damaged) {
        const store = { getItem: () => data };
        const day = new Day(store, '2027-01-13');
        assert.strictEqual(day.players, 0, `Failed for ${data}`);
    }
  });

  it('another date', () => {
    const store = { getItem: () => JSON.stringify({date: '2027-01-14', rows: [['A', 1, 1, 1]]}) };
    const day = new Day(store, '2027-01-13');
    assert.strictEqual(day.players, 0);
  });

  it('rude and empty names', () => {
    const day = new Day(null, '2027-01-13');
    day.add('ASS', { homes: 1, streets: 1, moves: 1 });
    day.add('', { homes: 1, streets: 1, moves: 1 });
    day.add('ABC', { homes: 1, streets: 1, moves: 1 });
    assert.strictEqual(day.rows()[0][0], 'YOU');
    assert.strictEqual(day.rows()[1][0], 'YOU');
    assert.strictEqual(day.rows()[2][0], 'ABC');
  });

  it('csv exactly', () => {
    const day = new Day(null, '2027-01-13');
    day.add('A', { homes: 10, streets: 1, moves: 5 });
    assert.strictEqual(day.csv(), 'player,name,homes,streets,moves\n1,A,10,1,5\n');
  });

  it('3000 players with all getters read 1000 times in under 200 ms', () => {
    const day = new Day(null, '2027-01-13');
    for (let i = 0; i < 3000; i++) {
        day.add('A', { homes: 1, streets: 1, moves: 1 });
    }
    const start = Date.now();
    for (let i = 0; i < 1000; i++) {
        day.players;
        day.homes;
        day.board;
        day.blocks;
    }
    const end = Date.now();
    assert.ok(end - start < 200, `Took ${end - start} ms`);
  });
});

export const TOWN = 1500;
export const BOARD = 10;

const RUDE = ['ASS','CUM','FAG','FUC','FUK','FUX','JEW','KKK','KYS','NIG','SEX','TIT','WTF','COK','DIK','GAY','NZI','SHT','PUS','VAG','CNT','DIE'];

export function clean(name) {
  let cleaned = (name || '').toUpperCase().replace(/[^A-Z]/g, '').substring(0, 3);
  if (!cleaned || RUDE.includes(cleaned)) return 'YOU';
  return cleaned;
}

import { better } from './shift.js';

export class Day {
  constructor(store, date, rows = null) {
    this.store = store;
    this.date = date;
    this._rows = [];
    if (rows) {
      this._rows = JSON.parse(JSON.stringify(rows));
    } else if (store) {
      try {
        const data = JSON.parse(store.getItem('night-shift/1') || '{}');
        if (data.date === date && Array.isArray(data.rows)) {
          this._rows = data.rows.filter(row => Array.isArray(row) && row.length === 4 && typeof row[0] === 'string' && typeof row[1] === 'number' && typeof row[2] === 'number' && typeof row[3] === 'number' && row[1] >= 0 && row[2] >= 0 && row[3] >= 0);
        }
      } catch (e) {
        // Ignored
      }
    }
    this._compute();
  }

  _compute() {
    this._players = this._rows.length;
    this._homes = this._rows.reduce((sum, row) => sum + row[1], 0);
    this._board = [...this._rows].map((row, i) => ({ name: row[0], homes: row[1], streets: row[2], moves: row[3], n: i + 1 }))
      .sort((a, b) => better(a, b) || (a.n - b.n))
      .slice(0, BOARD);
      
    this._blocks = [];
    let homesBefore = 0;
    const presentTown = Math.floor(this._homes / TOWN);
    const startOfPresentTown = presentTown * TOWN;

    for (let i = 0; i < this._rows.length; i++) {
        const row = this._rows[i];
        const homes = row[1];
        if (homes > 0) {
            const start = Math.max(homesBefore, startOfPresentTown);
            const end = Math.min(homesBefore + homes - 1, startOfPresentTown + TOWN - 1);
            
            if (start <= end) {
                this._blocks.push({
                    name: row[0],
                    from: start - startOfPresentTown,
                    homes: end - start + 1
                });
            }
        }
        homesBefore += homes;
    }
    this._blocks = this._blocks.reverse().slice(0, 12);
  }

  rows() {
    return JSON.parse(JSON.stringify(this._rows));
  }

  get players() { return this._players; }
  get homes() { return this._homes; }
  get board() { return this._board; }
  get blocks() { return this._blocks; }

  placeOf(result) {
    let place = 1;
    for (const row of this._rows) {
        if (better({homes: row[1], streets: row[2], moves: row[3]}, result) < 0) {
            place++;
        }
    }
    return place;
  }

  above(result) {
    let best = null;
    for (const row of this._rows) {
        const entry = {name: row[0], homes: row[1], streets: row[2], moves: row[3]};
        if (better(entry, result) < 0) {
            if (!best || better(entry, best) < 0) {
                best = entry;
            }
        }
    }
    return best;
  }

  add(name, result) {
    const row = [clean(name), result.homes, result.streets, result.moves];
    this._rows.push(row);
    this._compute();
    if (this.store) {
      try {
        this.store.setItem('night-shift/1', JSON.stringify({date: this.date, rows: this._rows}));
      } catch (e) {
        // Ignored
      }
    }
    return this.placeOf({homes: row[1], streets: row[2], moves: row[3]});
  }

  clear() {
    this._rows = [];
    this._compute();
    if (this.store) {
      try {
        this.store.removeItem('night-shift/1');
      } catch (e) {
        // Ignored
      }
    }
  }

  csv() {
    return 'player,name,homes,streets,moves\n' + this._rows.map((row, i) => `${i + 1},${row[0]},${row[1]},${row[2]},${row[3]}`).join('\n') + '\n';
  }
}

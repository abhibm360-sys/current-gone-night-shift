// The clock and the score of one shift. All times are seconds and come in as arguments.
export const SHIFT = 90; // seconds of work
export const WALK = 0.95; // the walk to the next street; the work clock stands still

export class Shift {
  constructor(seconds = SHIFT) {
    this.total = seconds;
    this.left = seconds;
    this.phase = 'ready'; // ready, work, walk, over
    this.streets = 0;
    this.moves = 0;
    this.bank = 0; // homes of the finished streets
    this.here = 0; // homes in this street
    this.on = 0; // homes in this street that have light right now
    this.since = 0; // work done when this street began
    this.grabbed = false;
    this.looks = [];
    this.times = [];
    this.walk = 0;
    this.there = false; // the walk is over, the page may call arrive()
  }

  get homes() { return this.bank + this.on; }
  get worked() { return this.total - this.left; }

  begin(total) { if (this.phase === 'ready') this.enter(total); }
  arrive(total) { if (this.phase === 'walk' && this.there) this.enter(total); }
  enter(total) {
    this.phase = 'work';
    this.here = total;
    this.on = 0;
    this.since = this.worked;
    this.grabbed = false;
  }

  /** Moves time on. Says 'over' once when the clock runs out and 'next' once when the walk is done. */
  tick(dt) {
    if (this.phase === 'work') {
      this.left = Math.max(0, this.left - dt);
      if (this.left > 0) return null;
      this.phase = 'over';
      return 'over';
    }
    if (this.phase === 'walk' && !this.there) {
      this.walk -= dt;
      if (this.walk > 0) return null;
      this.there = true;
      return 'next';
    }
    return null;
  }

  grab() {
    if (this.phase !== 'work' || this.grabbed) return;
    this.grabbed = true;
    this.looks.push(this.worked - this.since);
  }
  /** A box that hardly moved was only touched. */
  drop(travelled) { if (this.phase === 'work' && travelled > 6) this.moves++; }
  lit(n) { if (this.phase === 'work') this.on = n; }

  finish() {
    if (this.phase !== 'work' || this.on !== this.here) return false;
    this.streets++;
    this.bank += this.here;
    this.on = 0;
    this.times.push(this.worked - this.since);
    this.phase = 'walk';
    this.walk = WALK;
    this.there = false;
    return true;
  }

  result() {
    const { homes, streets, moves, worked } = this;
    const look = this.looks.length ? this.looks.reduce((a, b) => a + b, 0) / this.looks.length : 0;
    return { homes, streets, moves, look, fastest: this.times.length ? Math.min(...this.times) : null, pace: worked > 0 ? (homes / worked) * 60 : 0, tip: this.tip(look) };
  }
  tip(look) {
    const each = this.moves / this.homes;
    if (!this.streets) return 'Start with the box that sparks the most. One good move often clears three wires.';
    if (each > 2.4) return 'You moved the same boxes again and again. Look for the box with the most sparks first.';
    if (look > 2.5) return 'You think first, and that is right. Now grab the box while you are still thinking.';
    if (look < 0.5 && each > 1.6) return 'You grab at once. Half a second of looking saves two moves.';
    return 'Clean work. Pull the outer boxes wide first, then the middle sorts itself out.';
  }
}

/** Which of two results comes first in the list of the day. */
export function better(a, b) { return b.homes - a.homes || a.moves - b.moves || b.streets - a.streets; }

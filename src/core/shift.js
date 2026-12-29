export const SHIFT = 90;
export const WALK = 0.7;

export class Shift {
  constructor(seconds = SHIFT) {
    this.left = seconds;
    this.totalSeconds = seconds;
    this.phase = 'ready';
    this.streets = 0;
    this.homesFinished = 0;
    this.moves = 0;
    this.currentTotal = 0;
    this.currentLit = 0;
    this.lookTimes = [];
    this.firstGrabTime = null;
    this.streetWorkTimes = [];
    this.currentStreetWorkTime = 0;
    this.walkLeft = WALK;
    this.hasGrabbedInStreet = false;
    this.streetStartTime = 0;
    this.overReturned = false;
    this.nextReturned = false;
  }

  get homes() {
    return this.homesFinished + this.currentLit;
  }

  begin(total) {
    if (this.phase !== 'ready') return;
    this.phase = 'work';
    this.currentTotal = total;
    this.currentLit = 0;
    this.streetStartTime = this.totalSeconds - this.left;
    this.hasGrabbedInStreet = false;
    this.firstGrabTime = null;
  }

  tick(dt) {
    if (this.phase === 'work') {
      const workDoneBefore = this.totalSeconds - this.left;
      this.left = Math.max(0, this.left - dt);
      this.currentStreetWorkTime += (this.totalSeconds - this.left) - workDoneBefore;
      
      if (this.left <= 0) {
        this.phase = 'over';
        if (!this.overReturned) {
          this.overReturned = true;
          return 'over';
        }
      }
    } else if (this.phase === 'walk') {
      this.walkLeft -= dt;
      if (this.walkLeft <= 0 && !this.nextReturned) {
        this.nextReturned = true;
        return 'next';
      }
    }
    return null;
  }

  grab() {
    if (this.phase !== 'work') return;
    if (!this.hasGrabbedInStreet) {
      this.hasGrabbedInStreet = true;
      const timeElapsed = (this.totalSeconds - this.left) - this.streetStartTime;
      this.lookTimes.push(timeElapsed);
    }
  }

  drop(travelled) {
    if (this.phase !== 'work') return;
    if (travelled > 6) {
      this.moves++;
    }
  }

  lit(n) {
    if (this.phase !== 'work') return;
    this.currentLit = n;
  }

  finish() {
    if (this.phase !== 'work' || this.currentLit !== this.currentTotal) {
      return false;
    }
    this.streets++;
    this.homesFinished += this.currentTotal;
    this.streetWorkTimes.push(this.currentStreetWorkTime);
    this.currentStreetWorkTime = 0;
    this.currentLit = 0;
    this.phase = 'walk';
    this.walkLeft = WALK;
    this.nextReturned = false;
    return true;
  }

  arrive(total) {
    if (this.phase !== 'walk' || !this.nextReturned) return;
    this.phase = 'work';
    this.currentTotal = total;
    this.currentLit = 0;
    this.streetStartTime = this.totalSeconds - this.left;
    this.hasGrabbedInStreet = false;
  }

  result() {
    const look = this.lookTimes.length > 0 
      ? this.lookTimes.reduce((a, b) => a + b, 0) / this.lookTimes.length 
      : 0;
    const fastest = this.streetWorkTimes.length > 0 ? Math.min(...this.streetWorkTimes) : null;
    const workDone = this.totalSeconds - this.left;
    const pace = workDone > 0 ? (this.homes / (workDone / 60)) : 0;
    
    let tip = '';
    if (this.streets === 0) {
      tip = 'Start with the box that sparks the most. One good move often clears three wires.';
    } else if (this.moves / this.streets > 2.4 * (this.homesFinished / this.streets)) {
      tip = 'You moved the same boxes again and again. Look for the box with the most sparks first.';
    } else if (look > 2.5) {
      tip = 'You think first, and that is right. Now grab the box while you are still thinking.';
    } else if (look < 0.5 && (this.moves / this.homesFinished) > 1.6) {
      tip = 'You grab at once. Half a second of looking saves two moves.';
    } else {
      tip = 'Clean work. Pull the outer boxes wide first, then the middle sorts itself out.';
    }

    return {
      homes: this.homes,
      streets: this.streets,
      moves: this.moves,
      look,
      fastest,
      pace,
      tip
    };
  }
}

export function better(a, b) {
  if (a.homes !== b.homes) return b.homes - a.homes;
  if (a.moves !== b.moves) return a.moves - b.moves;
  return b.streets - a.streets;
}

// What a shift says about the player: three numbers from 0 to 100, each on a straight line between two marks.
const line = (v, best, worst, low) => Math.round(Math.max(low, Math.min(100, 100 - ((v - best) / (worst - best)) * (100 - low))));

export function skills({ homes, moves, look, pace }) {
  return [
    { name: 'Eye', score: moves ? line(look, 0.5, 4, 10) : 0 }, // seconds before the first grab in a street
    { name: 'Plan', score: homes ? line(moves / homes, 0.7, 3, 10) : 0 }, // moves for one home
    { name: 'Hand', score: line(pace, 24, 0, 0) }, // homes per minute
  ];
}

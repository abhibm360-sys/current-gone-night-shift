export function skills(result) {
  const eye = (result.moves === 0) ? 0 : (result.look <= 0.5 ? 100 : result.look >= 4 ? 10 : 100 - (result.look - 0.5) / (4 - 0.5) * 90);
  const plan = (result.homes === 0) ? 0 : (result.moves / result.homes <= 0.7) ? 100 : (result.moves / result.homes >= 3) ? 10 : 100 - (result.moves / result.homes - 0.7) / (3 - 0.7) * 90;
  const hand = (result.pace <= 0) ? 0 : (result.pace >= 24) ? 100 : (result.pace / 24) * 100;
  
  return {
    'Eye': { name: 'Eye', score: Math.round(Math.max(0, Math.min(100, eye))) },
    'Plan': { name: 'Plan', score: Math.round(Math.max(0, Math.min(100, plan))) },
    'Hand': { name: 'Hand', score: Math.round(Math.max(0, Math.min(100, hand))) }
  };
}

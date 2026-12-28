import { IMPORTANCE_POINTS } from '../constants.js';

// Plain functions with no database in them, so they are easy to test and to explain.
// `awayIds` is the list of people who are gone. An empty list means "today".

export function ownersLeft(service, awayIds = []) {
  return service.owners.filter((personId) => !awayIds.includes(personId));
}

// down: nobody can run it. thin: one person can. safe: two or more can.
export function serviceState(service, awayIds = []) {
  const count = ownersLeft(service, awayIds).length;
  if (count === 0) return 'down';
  return count === 1 ? 'thin' : 'safe';
}

// 0 to 100: how much of the team's work hangs on one person or on nobody.
// Every service adds its importance points, and the score is the share that isn't safe.
export function riskScore(services, awayIds = []) {
  let total = 0;
  let atRisk = 0;
  for (const service of services) {
    const points = IMPORTANCE_POINTS[service.importance];
    total += points;
    if (serviceState(service, awayIds) !== 'safe') atRisk += points;
  }
  return total === 0 ? 0 : Math.round((100 * atRisk) / total);
}

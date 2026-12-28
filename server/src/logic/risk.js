import { IMPORTANCE_POINTS } from '../constants.js';
import { spreadFrom } from './graph.js';

// Plain functions with no database in them, so they are easy to test and to explain.

// Someone who is gone for good. For a holiday, `days` is the number of days away.
export const FOR_GOOD = Infinity;

// The state of every service when the people in `awayIds` are away. An empty list means today.
//   down:  nobody can run it
//   hit:   it has people, but something it needs is down (the domino effect)
//   thin:  only one person can run it
//   waits: nobody can run it, but it can wait until they are back from a holiday
//   safe:  two or more people can run it
// `ownState` is the same without the domino effect.
export function findStates(services, awayIds = [], days = FOR_GOOD) {
  const states = services.map((service) => {
    const ownersLeft = service.owners.filter((personId) => !awayIds.includes(personId));
    const ownState = stateAlone(service, ownersLeft.length, days);
    return { id: service.id, ownersLeft, ownState, state: ownState };
  });

  const downIds = states.filter((item) => item.state === 'down').map((item) => item.id);
  for (const { id, step, causeId } of spreadFrom(services, downIds)) {
    Object.assign(
      states.find((item) => item.id === id),
      { state: 'hit', step, causeId },
    );
  }
  return states;
}

// Looks at the service alone, without what it needs.
function stateAlone(service, ownersLeft, days) {
  if (ownersLeft >= 2) return 'safe';
  if (ownersLeft === 1) return 'thin';
  const someoneComesBack = service.owners.length > 0 && days !== FOR_GOOD;
  return someoneComesBack && days <= service.safeDays ? 'waits' : 'down';
}

// 0 to 100. Every service adds its importance points, and the score is the share of the points
// that belongs to services that aren't safe.
export function riskScore(services, states) {
  let total = 0;
  let atRisk = 0;
  services.forEach((service, index) => {
    const points = IMPORTANCE_POINTS[service.importance];
    total += points;
    if (states[index].state !== 'safe') atRisk += points;
  });
  return total === 0 ? 0 : Math.round((100 * atRisk) / total);
}

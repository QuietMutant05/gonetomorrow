import { IMPORTANCE_POINTS } from '../constants.js';
import { suggestBackup } from './backup.js';
import { spreadFrom } from './graph.js';
import { findStates, riskScore } from './risk.js';

const OWNERS_NEEDED = 2;

// The smartest fix: the fewest handovers after which no single person leaving can stop
// a service that is at least as important as `protect`.
//
// Why no plan can be shorter: every service on the list needs a second person of its own,
// and one handover gives one more person to one service.
export function findPlan(team, protect = 'High') {
  // Work on a copy, so each handover can build on the ones before it.
  const services = team.services.map((service) => ({ ...service, owners: [...service.owners] }));
  const scoreNow = riskScore(services, findStates(services));

  const steps = [];
  let isPossible = true;
  for (const service of servicesToSecure(services, protect)) {
    while (service.owners.length < OWNERS_NEEDED) {
      const backup = suggestBackup(service, { ...team, services });
      if (!backup) {
        isPossible = false;
        break;
      }
      service.owners.push(backup.personId);
      steps.push({
        serviceId: service.id,
        ...backup,
        scoreAfter: riskScore(services, findStates(services)),
      });
    }
  }
  return { protect, scoreNow, scoreAfter: steps.at(-1)?.scoreAfter ?? scoreNow, steps, isPossible };
}

// The important services and everything they need, those with the most depending on them first.
function servicesToSecure(services, protect) {
  const isImportant = (service) =>
    IMPORTANCE_POINTS[service.importance] >= IMPORTANCE_POINTS[protect];

  return services
    .map((service) => {
      const dependentIds = spreadFrom(services, [service.id]).map((item) => item.id);
      const affected = services.filter(
        (other) => other.id === service.id || dependentIds.includes(other.id),
      );
      const points = affected.reduce((sum, item) => sum + IMPORTANCE_POINTS[item.importance], 0);
      return { service, points, isNeeded: affected.some(isImportant) };
    })
    .filter((item) => item.isNeeded && item.service.owners.length < OWNERS_NEEDED)
    .sort((a, b) => b.points - a.points)
    .map((item) => item.service);
}

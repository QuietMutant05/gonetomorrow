import { suggestBackup } from './backup.js';
import { FOR_GOOD, findStates, riskScore } from './risk.js';

// Answers the main question of the app: what happens if these people are gone?
// Leave out `days` when they leave for good.
export function findImpact(team, awayIds, days = FOR_GOOD) {
  const states = findStates(team.services, awayIds, days);
  const leavesForGood = days === FOR_GOOD;

  return {
    awayIds,
    days: leavesForGood ? null : days,
    scoreNow: riskScore(team.services, findStates(team.services)),
    scoreAfter: riskScore(team.services, states),
    services: states,
    handovers: findHandovers(team, awayIds, states),
    // Someone on holiday comes back, so they keep their access.
    accessToRemove: leavesForGood
      ? team.access.filter((item) => awayIds.includes(item.personId))
      : [],
  };
}

// Every service that these people run and that is left with one person or nobody.
function findHandovers(team, awayIds, states) {
  const handovers = [];
  team.services.forEach((service, index) => {
    const { ownersLeft, ownState } = states[index];
    const isTheirs = service.owners.some((personId) => awayIds.includes(personId));
    if (!isTheirs || ownersLeft.length >= 2 || ownState === 'waits') return;
    handovers.push({
      serviceId: service.id,
      // Urgent means nobody else can run it, so it has to happen before they go.
      urgent: ownersLeft.length === 0,
      backup: suggestBackup(service, team, awayIds),
    });
  });
  // true counts as 1, so the urgent ones come first.
  return handovers.sort((a, b) => b.urgent - a.urgent);
}

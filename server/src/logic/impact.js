import { suggestBackup } from './backup.js';
import { ownersLeft, riskScore, serviceState } from './risk.js';

// Answers the main question of the app: what happens if these people are gone?
export function findImpact(team, awayIds) {
  const services = team.services.map((service) => ({
    id: service.id,
    state: serviceState(service, awayIds),
    ownersLeft: ownersLeft(service, awayIds),
  }));

  return {
    awayIds,
    scoreNow: riskScore(team.services),
    scoreAfter: riskScore(team.services, awayIds),
    services,
    handovers: findHandovers(team, awayIds),
    accessToRemove: team.access.filter((item) => awayIds.includes(item.personId)),
  };
}

// Every service these people run that would be left with fewer than two owners.
function findHandovers(team, awayIds) {
  return (
    team.services
      .filter((service) => service.owners.some((personId) => awayIds.includes(personId)))
      .filter((service) => serviceState(service, awayIds) !== 'safe')
      .map((service) => ({
        serviceId: service.id,
        // Urgent means nobody else can run it, so it has to happen before they go.
        urgent: serviceState(service, awayIds) === 'down',
        backup: suggestBackup(service, team, awayIds),
      }))
      // true counts as 1, so the urgent ones come first.
      .sort((a, b) => b.urgent - a.urgent)
  );
}

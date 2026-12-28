// Suggests who should learn a service: first someone who is already learning it, then someone who
// runs a service connected to it, and after that the person who runs the fewest services.
export function suggestBackup(service, team, awayIds = []) {
  const candidates = team.people
    .filter((person) => !awayIds.includes(person.id) && !service.owners.includes(person.id))
    .map((person) => describeCandidate(person, service, team));
  if (candidates.length === 0) return null;

  // Lower rank wins, and between equal ranks the person with less to do.
  candidates.sort((a, b) => a.rank - b.rank || a.load - b.load);
  const { personId, reason } = candidates[0];
  return { personId, reason };
}

function describeCandidate(person, service, team) {
  const runs = team.services.filter((other) => other.owners.includes(person.id));
  const candidate = { personId: person.id, load: runs.length };

  const isLearning = team.handovers.some(
    (handover) => handover.serviceId === service.id && handover.personId === person.id,
  );
  if (isLearning) return { ...candidate, rank: 0, reason: 'Is already learning it' };

  const connected = runs.find((other) => areConnected(service, other));
  if (connected) {
    const reason = `Already runs ${connected.name}, which is connected to ${service.name}`;
    return { ...candidate, rank: 1, reason };
  }
  return { ...candidate, rank: 2, reason: `Runs the fewest services (${runs.length})` };
}

function areConnected(a, b) {
  return a.dependsOn.includes(b.id) || b.dependsOn.includes(a.id);
}

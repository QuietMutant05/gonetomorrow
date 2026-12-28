// Suggests who should learn a service: first someone who already runs a service connected to it,
// and among those the person who runs the fewest services.
export function suggestBackup(service, team, awayIds = []) {
  const candidates = team.people
    .filter((person) => !awayIds.includes(person.id) && !service.owners.includes(person.id))
    .map((person) => {
      const runs = team.services.filter((other) => other.owners.includes(person.id));
      const connected = runs.find((other) => areConnected(service, other));
      return { person, load: runs.length, connected };
    });
  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    if (Boolean(a.connected) !== Boolean(b.connected)) return a.connected ? -1 : 1;
    return a.load - b.load;
  });

  const { person, load, connected } = candidates[0];
  const reason = connected
    ? `Already runs ${connected.name}, which is connected to ${service.name}`
    : `Runs the fewest services (${load})`;
  return { personId: person.id, reason };
}

function areConnected(a, b) {
  return a.dependsOn.includes(b.id) || b.dependsOn.includes(a.id);
}

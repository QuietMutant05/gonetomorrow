// Walks from some services to everything that needs them, directly or through others.
// This is a breadth-first search: look at the neighbours, then at their neighbours, and so on.
export function findDependents(services, startIds) {
  const found = [];
  const seen = new Set(startIds);
  let current = startIds;

  while (current.length > 0) {
    const next = services.filter(
      (service) => !seen.has(service.id) && service.dependsOn.some((id) => current.includes(id)),
    );
    next.forEach((service) => seen.add(service.id));
    found.push(...next.map((service) => service.id));
    current = next.map((service) => service.id);
  }
  return found;
}

// A circle means that A needs B and B, maybe through others, needs A.
export function wouldMakeCircle(services, serviceId, dependsOn) {
  const needsThisService = findDependents(services, [serviceId]);
  return dependsOn.some((id) => id === serviceId || needsThisService.includes(id));
}

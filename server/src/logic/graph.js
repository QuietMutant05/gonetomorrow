// Follows trouble from some services to everything that needs them, directly or through others.
// This is a breadth-first search: look at the neighbours, then at their neighbours, and so on.
// `step` is how far away a service is, and `causeId` is the needed service that brought it down.
export function spreadFrom(services, startIds) {
  const reached = [];
  const seen = new Set(startIds);
  let current = startIds;

  for (let step = 1; current.length > 0; step += 1) {
    const next = [];
    for (const service of services) {
      const causeId = service.dependsOn.find((id) => current.includes(id));
      if (!causeId || seen.has(service.id)) continue;
      seen.add(service.id);
      next.push(service.id);
      reached.push({ id: service.id, step, causeId });
    }
    current = next;
  }
  return reached;
}

// A circle means that A needs B and B, maybe through others, needs A.
export function wouldMakeCircle(services, serviceId, dependsOn) {
  const needThisService = spreadFrom(services, [serviceId]).map((item) => item.id);
  return dependsOn.some((id) => id === serviceId || needThisService.includes(id));
}

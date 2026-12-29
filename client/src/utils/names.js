// The API sends ids. These turn them into the names people know.
export function nameOf(items, id) {
  return items.find((item) => item.id === id)?.name ?? 'Unknown';
}

export function servicesRunBy(team, personId) {
  return team.services.filter((service) => service.owners.includes(personId));
}

export function servicesOnlyRunBy(team, personId) {
  return servicesRunBy(team, personId).filter((service) => service.owners.length === 1);
}

import { Access } from './models/Access.js';
import { Person } from './models/Person.js';
import { Service } from './models/Service.js';

// Reads one account's whole team and turns it into plain objects with text ids,
// which is the shape that the browser and the functions in logic/ use.
export async function loadTeam(accountId) {
  const [people, services, access] = await Promise.all([
    Person.find({ account: accountId }).sort({ name: 1 }),
    Service.find({ account: accountId }).sort({ name: 1 }),
    Access.find({ account: accountId }).sort({ system: 1 }),
  ]);
  return {
    people: people.map(toPlainPerson),
    services: services.map(toPlainService),
    access: access.map(toPlainAccess),
  };
}

export function toPlainPerson(person) {
  return { id: person.id, name: person.name, role: person.role, isSample: person.isSample };
}

export function toPlainService(service) {
  return {
    id: service.id,
    name: service.name,
    importance: service.importance,
    owners: service.owners.map(String),
    dependsOn: service.dependsOn.map(String),
    safeDays: service.safeDays,
    isSample: service.isSample,
  };
}

export function toPlainAccess(access) {
  return {
    id: access.id,
    personId: String(access.person),
    system: access.system,
    level: access.level,
  };
}

import { Access } from './models/Access.js';
import { Person } from './models/Person.js';
import { Service } from './models/Service.js';

// A made-up team, so anyone can try the app in one click. None of these people are real.
const PEOPLE = [
  ['Meera', 'Platform engineer'],
  ['Arjun', 'Backend engineer'],
  ['Kabir', 'Backend engineer'],
  ['Zoya', 'Data engineer'],
  ['Dev', 'Frontend engineer'],
];

// name, importance, who can run it, what it needs, days it can run with nobody looking after it
const SERVICES = [
  ['Cloud servers', 'High', ['Meera'], [], 3],
  ['Database', 'High', ['Meera', 'Arjun'], ['Cloud servers'], 1],
  ['Log-in', 'High', ['Meera'], ['Database'], 30],
  ['Payments', 'High', ['Arjun', 'Kabir'], ['Database', 'Log-in'], 0],
  ['Email sender', 'Low', ['Kabir'], ['Cloud servers'], 7],
  ['Order reports', 'Medium', ['Zoya'], ['Database'], 14],
  ['Website', 'High', ['Dev', 'Arjun'], ['Log-in', 'Payments'], 2],
  ['Help centre', 'Low', ['Dev'], [], 60],
];

const ACCESS = [
  ['Meera', 'AWS production', 'Admin'],
  ['Meera', 'Domain and DNS', 'Admin'],
  ['Meera', 'GitHub organisation', 'Admin'],
  ['Arjun', 'AWS production', 'Write'],
  ['Arjun', 'Payment gateway', 'Admin'],
  ['Kabir', 'Payment gateway', 'Read'],
  ['Kabir', 'Email provider', 'Admin'],
  ['Zoya', 'Data warehouse', 'Admin'],
  ['Dev', 'Website hosting', 'Admin'],
];

export async function addSampleTeam(account) {
  const people = await Person.insertMany(
    PEOPLE.map(([name, role]) => ({ account, name, role, isSample: true })),
  );
  const personId = Object.fromEntries(people.map((person) => [person.name, person.id]));

  // One at a time and in this order, because a service can only point to one that already exists.
  const serviceId = {};
  for (const [name, importance, owners, dependsOn, safeDays] of SERVICES) {
    const service = await Service.create({
      account,
      name,
      importance,
      owners: owners.map((owner) => personId[owner]),
      dependsOn: dependsOn.map((needed) => serviceId[needed]),
      safeDays,
      isSample: true,
    });
    serviceId[name] = service.id;
  }

  await Access.insertMany(
    ACCESS.map(([name, system, level]) => ({ account, person: personId[name], system, level })),
  );
}

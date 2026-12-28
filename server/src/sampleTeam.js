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

// name, importance, who can run it, what it needs
const SERVICES = [
  ['Cloud servers', 'High', ['Meera'], []],
  ['Database', 'High', ['Meera', 'Arjun'], ['Cloud servers']],
  ['Log-in', 'High', ['Meera'], ['Database']],
  ['Payments', 'High', ['Arjun', 'Kabir'], ['Database', 'Log-in']],
  ['Email sender', 'Low', ['Kabir'], ['Cloud servers']],
  ['Order reports', 'Medium', ['Zoya'], ['Database']],
  ['Website', 'High', ['Dev', 'Arjun'], ['Log-in', 'Payments']],
  ['Help centre', 'Low', ['Dev'], []],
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
  for (const [name, importance, owners, dependsOn] of SERVICES) {
    const service = await Service.create({
      account,
      name,
      importance,
      owners: owners.map((owner) => personId[owner]),
      dependsOn: dependsOn.map((needed) => serviceId[needed]),
      isSample: true,
    });
    serviceId[name] = service.id;
  }

  await Access.insertMany(
    ACCESS.map(([name, system, level]) => ({ account, person: personId[name], system, level })),
  );
}

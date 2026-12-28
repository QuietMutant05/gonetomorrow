import { describe, expect, it } from 'vitest';
import { findPlan } from '../src/logic/plan.js';
import { findStates } from '../src/logic/risk.js';

const people = ['ana', 'ben', 'cy'].map((id) => ({ id, name: id }));

function service(id, owners, importance, dependsOn = []) {
  return { id, name: id, owners, importance, dependsOn, safeDays: 0 };
}

// The goal in plain words: whoever leaves, every important service keeps running.
function isSafe(services, protect = ['High']) {
  return people.every((person) =>
    findStates(services, [person.id]).every(
      ({ state }, index) =>
        !protect.includes(services[index].importance) || (state !== 'down' && state !== 'hit'),
    ),
  );
}

function applySteps(services, steps) {
  return services.map((item) => ({
    ...item,
    owners: [
      ...item.owners,
      ...steps.filter((step) => step.serviceId === item.id).map((step) => step.personId),
    ],
  }));
}

describe('findPlan', () => {
  it('also secures what an important service needs, and leaves the rest alone', () => {
    const services = [
      service('servers', ['ana'], 'Low'),
      service('shop', ['ana', 'ben'], 'High', ['servers']),
      service('blog', ['cy'], 'Low'),
    ];
    const plan = findPlan({ people, services, handovers: [] });

    expect(plan.steps.map((step) => step.serviceId)).toEqual(['servers']);
    expect(plan.scoreAfter).toBeLessThan(plan.scoreNow);
    expect(findPlan({ people, services, handovers: [] }, 'Low').steps).toHaveLength(2);
  });

  it('starts with the service that the most depends on', () => {
    const services = [
      service('shop', ['ana'], 'High', ['servers']),
      service('servers', ['ana'], 'High'),
    ];
    expect(findPlan({ people, services, handovers: [] }).steps[0].serviceId).toBe('servers');
  });

  it('has no steps for a team that is already safe', () => {
    const plan = findPlan({
      people,
      services: [service('shop', ['ana', 'ben'], 'High')],
      handovers: [],
    });
    expect(plan).toMatchObject({ steps: [], scoreNow: 0, scoreAfter: 0, isPossible: true });
  });

  it('says so when the team is too small', () => {
    const plan = findPlan({
      people: [people[0]],
      services: [service('shop', ['ana'], 'High')],
      handovers: [],
    });
    expect(plan).toMatchObject({ steps: [], isPossible: false });
  });

  it('gives a plan that works and that no shorter plan can match', () => {
    // Every team of three services in a chain, for each mix of owners: 5 x 5 x 5 = 125 teams.
    const ownerChoices = [[], ['ana'], ['ben'], ['ana', 'ben'], ['ana', 'ben', 'cy']];
    for (const a of ownerChoices) {
      for (const b of ownerChoices) {
        for (const c of ownerChoices) {
          const services = [
            service('a', a, 'Low'),
            service('b', b, 'High', ['a']),
            service('c', c, 'Low', ['b']),
          ];
          const { steps } = findPlan({ people, services, handovers: [] });
          expect(isSafe(applySteps(services, steps))).toBe(true);
          expect(steps.length).toBe(fewestByTryingEverything(services));
        }
      }
    }
  });
});

// Tries every possible set of handovers, smaller sets first, until one makes the team safe.
function fewestByTryingEverything(services) {
  const allSteps = services.flatMap((item) =>
    people
      .filter((person) => !item.owners.includes(person.id))
      .map((person) => ({ serviceId: item.id, personId: person.id })),
  );
  let sets = [[]];
  for (let size = 0; size <= allSteps.length; size += 1) {
    if (sets.some((steps) => isSafe(applySteps(services, steps)))) return size;
    sets = sets.flatMap((steps) =>
      allSteps.slice(allSteps.indexOf(steps.at(-1)) + 1).map((step) => [...steps, step]),
    );
  }
  return Infinity;
}

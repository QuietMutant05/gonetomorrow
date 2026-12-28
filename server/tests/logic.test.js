import { describe, expect, it } from 'vitest';
import { suggestBackup } from '../src/logic/backup.js';
import { spreadFrom, wouldMakeCircle } from '../src/logic/graph.js';
import { findImpact } from '../src/logic/impact.js';
import { findStates, riskScore } from '../src/logic/risk.js';

function service(id, owners, { importance = 'Medium', dependsOn = [], safeDays = 0 } = {}) {
  return { id, name: id, owners, importance, dependsOn, safeDays };
}

const people = ['ana', 'ben', 'cy'].map((id) => ({ id, name: id }));

// { shop: 'thin', ... } is easier to read in a test than a list of objects.
function statesOf(services, awayIds, days) {
  const states = findStates(services, awayIds, days);
  return Object.fromEntries(states.map((item) => [item.id, item.state]));
}

describe('findStates', () => {
  it('counts only the people who are still there', () => {
    const services = [service('shop', ['ana', 'ben'])];
    expect(statesOf(services)).toEqual({ shop: 'safe' });
    expect(statesOf(services, ['ana'])).toEqual({ shop: 'thin' });
    expect(statesOf(services, ['ana', 'ben'])).toEqual({ shop: 'down' });
  });

  it('spreads trouble to every service that needs one that is down', () => {
    const services = [
      service('servers', ['ana']),
      service('database', ['ben', 'cy'], { dependsOn: ['servers'] }),
      service('shop', ['ben', 'cy'], { dependsOn: ['database'] }),
      service('blog', ['ben', 'cy']),
    ];
    expect(statesOf(services, ['ana'])).toEqual({
      servers: 'down',
      database: 'hit',
      shop: 'hit',
      blog: 'safe',
    });
    // The reason is the nearest needed service, one step at a time.
    expect(findStates(services, ['ana'])[2]).toMatchObject({ step: 2, causeId: 'database' });
  });

  it('lets a service wait during a holiday that is short enough', () => {
    const services = [service('shop', ['ana'], { safeDays: 7 })];
    expect(statesOf(services, ['ana'], 7)).toEqual({ shop: 'waits' });
    expect(statesOf(services, ['ana'], 8)).toEqual({ shop: 'down' });
    expect(statesOf(services, ['ana'])).toEqual({ shop: 'down' });
  });

  it('never waits for a service that has no owner at all', () => {
    const services = [service('shop', [], { safeDays: 30 })];
    expect(statesOf(services, ['ana'], 7)).toEqual({ shop: 'down' });
  });
});

describe('riskScore', () => {
  const scoreOf = (services, awayIds) => riskScore(services, findStates(services, awayIds));

  it('is the share of importance points on services that are not safe', () => {
    const services = [
      service('safe', ['ana', 'ben'], { importance: 'High' }), // 3 points, safe
      service('thin', ['ana'], { importance: 'Medium' }), // 2 points, one person
      service('nobody', [], { importance: 'Low' }), // 1 point, down
    ];
    expect(scoreOf(services)).toBe(50); // 3 of 6 points
    expect(scoreOf(services, ['ben'])).toBe(100);
  });

  it('is 0 for a team with no services', () => {
    expect(scoreOf([])).toBe(0);
  });
});

describe('suggestBackup', () => {
  it('prefers someone who runs a connected service, even if they are busier', () => {
    const payments = service('payments', ['ana'], { dependsOn: ['database'] });
    const team = {
      people,
      services: [payments, service('database', ['ben']), service('mail', ['ben'])],
      handovers: [],
    };
    expect(suggestBackup(payments, team).personId).toBe('ben');
  });

  it('otherwise takes the person who runs the fewest services', () => {
    const payments = service('payments', ['ana']);
    const team = { people, services: [payments, service('mail', ['ben'])], handovers: [] };
    expect(suggestBackup(payments, team).personId).toBe('cy');
  });

  it('sticks with someone who is already learning it', () => {
    const payments = service('payments', ['ana'], { dependsOn: ['database'] });
    const team = {
      people,
      services: [payments, service('database', ['ben'])],
      handovers: [{ serviceId: 'payments', personId: 'cy' }],
    };
    expect(suggestBackup(payments, team).personId).toBe('cy');
  });

  it('never suggests an owner or someone who is leaving', () => {
    const payments = service('payments', ['ana']);
    const team = { people, services: [payments], handovers: [] };
    expect(suggestBackup(payments, team, ['ben', 'cy'])).toBe(null);
  });
});

describe('graph', () => {
  const chain = [
    service('servers', []),
    service('database', [], { dependsOn: ['servers'] }),
    service('shop', [], { dependsOn: ['database'] }),
    service('blog', []),
  ];

  it('finds what depends on a service, also through others', () => {
    expect(spreadFrom(chain, ['servers']).map((item) => item.id)).toEqual(['database', 'shop']);
    expect(spreadFrom(chain, ['blog'])).toEqual([]);
  });

  it('spots a circle, short or long', () => {
    expect(wouldMakeCircle(chain, 'servers', ['servers'])).toBe(true);
    expect(wouldMakeCircle(chain, 'servers', ['shop'])).toBe(true);
    expect(wouldMakeCircle(chain, 'shop', ['blog'])).toBe(false);
  });
});

describe('findImpact', () => {
  const team = {
    people,
    services: [
      service('blog', ['ana', 'ben']),
      service('servers', ['ana']),
      service('mail', ['cy']),
    ],
    access: [
      { id: '1', personId: 'ana', system: 'AWS', level: 'Admin' },
      { id: '2', personId: 'ben', system: 'AWS', level: 'Read' },
    ],
    handovers: [],
  };
  const impact = findImpact(team, ['ana']);

  it('marks what stops and what hangs on one person', () => {
    const states = Object.fromEntries(impact.services.map((item) => [item.id, item.state]));
    expect(states).toEqual({ blog: 'thin', servers: 'down', mail: 'thin' });
  });

  it('puts the urgent handover first and leaves out services they never ran', () => {
    expect(impact.handovers.map((item) => [item.serviceId, item.urgent])).toEqual([
      ['servers', true],
      ['blog', false],
    ]);
  });

  it('lists only their access', () => {
    expect(impact.accessToRemove.map((item) => item.id)).toEqual(['1']);
  });

  it('keeps the access of someone who is only on holiday', () => {
    expect(findImpact(team, ['ana'], 14).accessToRemove).toEqual([]);
  });

  it('needs no cover for a service that can wait, even if something it needs is down', () => {
    const services = [
      service('servers', ['ana']),
      service('login', ['ana'], { dependsOn: ['servers'], safeDays: 30 }),
    ];
    const holiday = findImpact({ people, services, access: [], handovers: [] }, ['ana'], 14);
    expect(holiday.services[1].state).toBe('hit');
    expect(holiday.handovers.map((item) => item.serviceId)).toEqual(['servers']);
  });

  it('can take two people away at once', () => {
    const both = findImpact(team, ['ana', 'ben']);
    expect(both.services.find((item) => item.id === 'blog').state).toBe('down');
    expect(both.handovers.every((item) => item.backup.personId === 'cy')).toBe(true);
  });
});

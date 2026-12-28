import { describe, expect, it } from 'vitest';
import { suggestBackup } from '../src/logic/backup.js';
import { findDependents, wouldMakeCircle } from '../src/logic/graph.js';
import { findImpact } from '../src/logic/impact.js';
import { riskScore, serviceState } from '../src/logic/risk.js';

function service(id, owners, { importance = 'Medium', dependsOn = [] } = {}) {
  return { id, name: id, owners, importance, dependsOn };
}

const people = ['ana', 'ben', 'cy'].map((id) => ({ id, name: id }));

describe('serviceState', () => {
  it('counts only the people who are still there', () => {
    const shared = service('shop', ['ana', 'ben']);
    expect(serviceState(shared)).toBe('safe');
    expect(serviceState(shared, ['ana'])).toBe('thin');
    expect(serviceState(shared, ['ana', 'ben'])).toBe('down');
  });
});

describe('riskScore', () => {
  it('is the share of importance points on services with fewer than two owners', () => {
    const services = [
      service('safe', ['ana', 'ben'], { importance: 'High' }), // 3 points, safe
      service('thin', ['ana'], { importance: 'Medium' }), // 2 points, at risk
      service('nobody', [], { importance: 'Low' }), // 1 point, at risk
    ];
    expect(riskScore(services)).toBe(50); // 3 of 6 points
    expect(riskScore(services, ['ben'])).toBe(100);
  });

  it('is 0 for a team with no services', () => {
    expect(riskScore([])).toBe(0);
  });
});

describe('suggestBackup', () => {
  it('prefers someone who runs a connected service, even if they are busier', () => {
    const payments = service('payments', ['ana'], { dependsOn: ['database'] });
    const team = {
      people,
      services: [payments, service('database', ['ben']), service('mail', ['ben'])],
    };
    expect(suggestBackup(payments, team).personId).toBe('ben');
  });

  it('otherwise takes the person who runs the fewest services', () => {
    const payments = service('payments', ['ana']);
    const team = { people, services: [payments, service('mail', ['ben'])] };
    expect(suggestBackup(payments, team).personId).toBe('cy');
  });

  it('never suggests an owner or someone who is leaving', () => {
    const payments = service('payments', ['ana']);
    expect(suggestBackup(payments, { people, services: [payments] }, ['ben', 'cy'])).toBe(null);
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
    expect(findDependents(chain, ['servers'])).toEqual(['database', 'shop']);
    expect(findDependents(chain, ['blog'])).toEqual([]);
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
});

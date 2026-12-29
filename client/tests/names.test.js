import { describe, expect, it } from 'vitest';
import { servicesOnlyRunBy } from '../src/utils/names.js';

const team = {
  services: [
    { id: 'shop', owners: ['asha'] },
    { id: 'servers', owners: ['asha', 'kabir'] },
    { id: 'database', owners: ['asha'] },
    { id: 'blog', owners: ['meera'] },
    { id: 'emails', owners: [] },
  ],
};

describe('servicesOnlyRunBy', () => {
  it('finds the services where the person is the only owner', () => {
    expect(servicesOnlyRunBy(team, 'asha').map((service) => service.id)).toEqual([
      'shop',
      'database',
    ]);
  });

  it('finds nothing for someone who shares everything they run', () => {
    expect(servicesOnlyRunBy(team, 'kabir')).toEqual([]);
  });
});

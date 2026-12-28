import { describe, expect, it } from 'vitest';
import { CARD, layoutMap } from '../src/utils/mapLayout.js';

const services = [
  { id: 'shop', dependsOn: ['database', 'servers'] },
  { id: 'servers', dependsOn: [] },
  { id: 'database', dependsOn: ['servers'] },
  { id: 'blog', dependsOn: [] },
];

describe('layoutMap', () => {
  const { positions, lines } = layoutMap(services);

  it('puts a service to the right of everything it needs', () => {
    expect(positions.servers.x).toBe(0);
    expect(positions.database.x).toBeGreaterThan(positions.servers.x + CARD.width);
    expect(positions.shop.x).toBeGreaterThan(positions.database.x + CARD.width);
  });

  it('never puts two services in the same place', () => {
    const places = Object.values(positions).map(({ x, y }) => `${x},${y}`);
    expect(new Set(places).size).toBe(services.length);
  });

  it('draws one line for each need', () => {
    expect(lines.map((line) => line.id).sort()).toEqual([
      'database-shop',
      'servers-database',
      'servers-shop',
    ]);
  });

  it('runs a line below the cards when it skips a column', () => {
    const skipping = lines.find((line) => line.id === 'servers-shop');
    const direct = lines.find((line) => line.id === 'servers-database');
    expect(skipping.path).toContain('L');
    expect(direct.path).not.toContain('L');
  });

  it('copes with a circle', () => {
    const circle = [
      { id: 'a', dependsOn: ['b'] },
      { id: 'b', dependsOn: ['a'] },
    ];
    expect(layoutMap(circle).lines).toHaveLength(2);
  });

  it('copes with an empty team', () => {
    expect(layoutMap([]).lines).toEqual([]);
  });
});

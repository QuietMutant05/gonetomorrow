import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { clearTestDb, closeTestDb, openTestDb, registerUser } from './testDb.js';

let headers;
let team;

beforeAll(openTestDb);
beforeEach(async () => {
  await clearTestDb();
  headers = await registerUser();
  team = (await send('post', '/team/sample')).body;
});
afterAll(closeTestDb);

function send(method, path, body, asUser = headers) {
  return request(app)[method](`/api${path}`).set(asUser).send(body);
}

const personId = (name) => team.people.find((person) => person.name === name).id;
const serviceNamed = async (name) =>
  (await send('get', '/team')).body.services.find((service) => service.name === name);

async function startHandover(serviceName, personName) {
  const service = await serviceNamed(serviceName);
  return send('post', '/handovers', { service: service.id, person: personId(personName) });
}

describe('a handover', () => {
  it('makes the backup an owner only after the last step, and logs it', async () => {
    const started = await startHandover('Cloud servers', 'Kabir');
    expect(started.status).toBe(201);
    const path = `/handovers/${started.body.handover.id}/steps`;

    for (let step = 1; step <= 3; step += 1) {
      const res = await send('patch', path);
      expect(res.body.isFinished).toBe(false);
      expect(res.body.handover.stepsDoneAt.filter(Boolean)).toHaveLength(step);
    }
    expect((await serviceNamed('Cloud servers')).state).toBe('thin');

    expect((await send('patch', path)).body.isFinished).toBe(true);
    const service = await serviceNamed('Cloud servers');
    expect(service.state).toBe('safe');
    expect(service.owners).toContain(personId('Kabir'));

    expect((await send('get', '/team')).body.handovers).toEqual([]);
    const { entries } = (await send('get', '/history')).body;
    expect(entries[0].text).toBe(
      'Kabir finished all 4 steps and can now run Cloud servers. Risk went from 53 to 37.',
    );
    // Nothing is left to finish a second time.
    expect((await send('patch', path)).status).toBe(404);
  });

  it('refuses someone who can already run it, and a second start', async () => {
    expect((await startHandover('Cloud servers', 'Meera')).status).toBe(409);
    expect((await startHandover('Cloud servers', 'Kabir')).status).toBe(201);
    expect((await startHandover('Cloud servers', 'Kabir')).status).toBe(409);
  });

  it('can be stopped, and goes away with its person or its service', async () => {
    const { handover } = (await startHandover('Cloud servers', 'Kabir')).body;
    expect((await send('delete', `/handovers/${handover.id}`)).status).toBe(204);

    await startHandover('Cloud servers', 'Kabir');
    await startHandover('Log-in', 'Dev');
    for (const access of team.access.filter((item) => item.personId === personId('Kabir'))) {
      await send('delete', `/access/${access.id}`);
    }
    expect((await send('delete', `/people/${personId('Kabir')}`)).status).toBe(204);
    await send('delete', `/services/${(await serviceNamed('Log-in')).id}`);
    expect((await send('get', '/team')).body.handovers).toEqual([]);
  });

  it('is out of reach for another account', async () => {
    const { handover } = (await startHandover('Cloud servers', 'Kabir')).body;
    const other = await registerUser('ravi@example.com');

    expect((await send('get', '/team', undefined, other)).body.handovers).toEqual([]);
    expect((await send('patch', `/handovers/${handover.id}/steps`, {}, other)).status).toBe(404);
    expect((await send('delete', `/handovers/${handover.id}`, {}, other)).status).toBe(404);
  });
});

describe('removing access', () => {
  it('is logged with the system, the level and the person', async () => {
    const access = team.access.find((item) => item.system === 'Domain and DNS');
    expect((await send('delete', `/access/${access.id}`)).status).toBe(204);

    const { entries } = (await send('get', '/history')).body;
    expect(entries.map((entry) => entry.text)).toEqual([
      'Admin access to Domain and DNS was removed from Meera.',
    ]);
  });
});

describe('GET /api/history', () => {
  it('gives every entry, or only the kind that was asked for', async () => {
    const { handover } = (await startHandover('Cloud servers', 'Kabir')).body;
    for (let step = 1; step <= 4; step += 1) await send('patch', `/handovers/${handover.id}/steps`);
    await send('delete', `/access/${team.access[0].id}`);

    const kindsIn = async (path) =>
      (await send('get', path)).body.entries.map((entry) => entry.kind);
    expect(await kindsIn('/history')).toEqual(['access', 'handover']);
    expect(await kindsIn('/history?kind=handover')).toEqual(['handover']);
    expect(await kindsIn('/history?kind=access')).toEqual(['access']);
  });

  it('refuses an unknown, an empty and a repeated kind', async () => {
    expect((await send('get', '/history?kind=other')).status).toBe(400);
    expect((await send('get', '/history?kind=')).status).toBe(400);
    expect((await send('get', '/history?kind=access&kind=access')).status).toBe(400);
  });
});

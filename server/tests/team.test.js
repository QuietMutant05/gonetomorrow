import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { Person } from '../src/models/Person.js';
import { Service } from '../src/models/Service.js';
import { clearTestDb, closeTestDb, openTestDb, registerUser } from './testDb.js';

let headers;

beforeAll(openTestDb);
beforeEach(async () => {
  await clearTestDb();
  headers = await registerUser();
});
afterAll(closeTestDb);

const get = (path, asUser = headers) => request(app).get(`/api${path}`).set(asUser);
const post = (path, body, asUser = headers) =>
  request(app).post(`/api${path}`).set(asUser).send(body);
const put = (path, body, asUser = headers) =>
  request(app).put(`/api${path}`).set(asUser).send(body);
const remove = (path, asUser = headers) => request(app).delete(`/api${path}`).set(asUser);

async function addPerson(name) {
  const res = await post('/people', { name, role: 'Engineer' });
  return res.body.person;
}

async function addService(name, fields = {}) {
  const res = await post('/services', { name, ...fields });
  return res.body.service;
}

function namesWithState(team, impact, state) {
  const ids = impact.services.filter((item) => item.state === state).map((item) => item.id);
  return team.services.filter((item) => ids.includes(item.id)).map((item) => item.name);
}

describe('people', () => {
  it('adds, renames and lists a person', async () => {
    const { id } = await addPerson('Asha');
    const res = await put(`/people/${id}`, { name: 'Asha K', role: '' });
    expect(res.status).toBe(200);

    const team = await get('/team');
    expect(team.body.people).toEqual([{ id, name: 'Asha K', role: '', isSample: false }]);
  });

  it('needs a name', async () => {
    const res = await post('/people', { name: '  ' });
    expect(res.status).toBe(400);
    expect(res.body.fieldErrors.name).toBe('Name is required');
    expect(await Person.countDocuments()).toBe(0);
  });

  it('keeps a person whose access is still open, and cleans up when they are deleted', async () => {
    const person = await addPerson('Asha');
    await addService('Shop', { owners: [person.id] });
    const { access } = (await post('/access', { person: person.id, system: 'AWS' })).body;

    expect((await remove(`/people/${person.id}`)).status).toBe(409);
    await remove(`/access/${access.id}`);
    expect((await remove(`/people/${person.id}`)).status).toBe(204);

    const { body } = await get('/team');
    expect(body.people).toEqual([]);
    expect(body.services[0].owners).toEqual([]);
  });
});

describe('services', () => {
  it('saves owners and needed services, counting a repeated owner once', async () => {
    const person = await addPerson('Asha');
    const database = await addService('Database');
    const res = await post('/services', {
      name: 'Shop',
      importance: 'High',
      owners: [person.id, person.id],
      dependsOn: [database.id],
    });

    expect(res.status).toBe(201);
    expect(res.body.service).toMatchObject({
      importance: 'High',
      owners: [person.id],
      dependsOn: [database.id],
    });
  });

  it('refuses a wrong importance and a broken id', async () => {
    const res = await post('/services', { name: 'Shop', importance: 'Huge', owners: ['x'] });
    expect(res.status).toBe(400);
    expect(res.body.fieldErrors.importance).toBeTruthy();
    expect(res.body.fieldErrors['owners[0]']).toBeTruthy();
  });

  it('refuses services that would need each other in a circle', async () => {
    const database = await addService('Database');
    const shop = await addService('Shop', { dependsOn: [database.id] });

    const res = await put(`/services/${database.id}`, { name: 'Database', dependsOn: [shop.id] });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('circle');
  });

  it('is taken out of other services when deleted', async () => {
    const database = await addService('Database');
    await addService('Shop', { dependsOn: [database.id] });

    expect((await remove(`/services/${database.id}`)).status).toBe(204);
    expect((await Service.findOne({ name: 'Shop' })).dependsOn).toHaveLength(0);
  });
});

describe('access', () => {
  it('adds and deletes', async () => {
    const person = await addPerson('Asha');
    const res = await post('/access', { person: person.id, system: 'AWS', level: 'Admin' });
    expect(res.status).toBe(201);
    expect(res.body.access).toMatchObject({ personId: person.id, system: 'AWS', level: 'Admin' });

    expect((await remove(`/access/${res.body.access.id}`)).status).toBe(204);
    expect((await get('/team')).body.access).toEqual([]);
  });
});

describe('the sample team', () => {
  it('fills an empty team once and is marked as a sample', async () => {
    const res = await post('/team/sample');
    expect(res.status).toBe(201);
    expect(res.body.people).toHaveLength(5);
    expect(res.body.people.every((person) => person.isSample)).toBe(true);
    expect((await post('/team/sample')).status).toBe(409);
  });
});

describe('GET /api/impact', () => {
  it('shows what stops when someone leaves', async () => {
    const team = (await post('/team/sample')).body;
    const meera = team.people.find((person) => person.name === 'Meera');

    const res = await get(`/impact?away=${meera.id}`);

    expect(res.status).toBe(200);
    expect(namesWithState(team, res.body, 'down')).toEqual(['Cloud servers', 'Log-in']);
    expect(namesWithState(team, res.body, 'hit')).toEqual([
      'Database',
      'Email sender',
      'Order reports',
      'Payments',
      'Website',
    ]);
    expect(res.body.scoreAfter).toBeGreaterThan(res.body.scoreNow);
    expect(res.body.accessToRemove).toHaveLength(3);
  });

  it('counts what can wait during a holiday', async () => {
    const team = (await post('/team/sample')).body;
    const meera = team.people.find((person) => person.name === 'Meera');

    const res = await get(`/impact?away=${meera.id}&days=2`);

    expect(namesWithState(team, res.body, 'down')).toEqual([]);
    expect(namesWithState(team, res.body, 'waits')).toEqual(['Cloud servers', 'Log-in']);
    expect(res.body.accessToRemove).toEqual([]);
    expect((await get(`/impact?away=${meera.id}&days=0`)).status).toBe(400);
  });

  it('refuses nobody, a broken id and a person who does not exist', async () => {
    expect((await get('/impact')).status).toBe(400);
    expect((await get('/impact?away=')).status).toBe(400);
    expect((await get('/impact?away=abc')).status).toBe(400);
    expect((await get('/impact?away=64b000000000000000000000')).status).toBe(404);
  });
});

describe('GET /api/plan', () => {
  it('gives the fewest handovers for the sample team', async () => {
    const team = (await post('/team/sample')).body;
    const res = await get('/plan?protect=High');

    const names = res.body.steps.map(
      (step) => team.services.find((item) => item.id === step.serviceId).name,
    );
    expect(names).toEqual(['Cloud servers', 'Log-in']);
    expect(res.body.scoreNow).toBe(team.score);
    expect(res.body.scoreAfter).toBeLessThan(team.score);
    expect((await get('/plan?protect=Huge')).status).toBe(400);
  });
});

describe('who can see what', () => {
  it('refuses every route without a log-in', async () => {
    expect((await request(app).get('/api/team')).status).toBe(401);
    expect((await request(app).post('/api/people').send({ name: 'A' })).status).toBe(401);
  });

  it("keeps one account out of another's team", async () => {
    const person = await addPerson('Asha');
    const service = await addService('Shop', { owners: [person.id] });
    const access = (await post('/access', { person: person.id, system: 'AWS' })).body.access;
    const other = await registerUser('ravi@example.com');

    expect((await get('/team', other)).body).toMatchObject({ people: [], services: [] });
    expect((await get(`/impact?away=${person.id}`, other)).status).toBe(404);
    expect((await put(`/people/${person.id}`, { name: 'X' }, other)).status).toBe(404);
    expect((await remove(`/people/${person.id}`, other)).status).toBe(404);
    expect((await put(`/services/${service.id}`, { name: 'X' }, other)).status).toBe(404);
    expect((await remove(`/services/${service.id}`, other)).status).toBe(404);
    expect((await post('/access', { person: person.id, system: 'X' }, other)).status).toBe(404);
    expect((await remove(`/access/${access.id}`, other)).status).toBe(404);
    expect((await post('/services', { name: 'X', owners: [person.id] }, other)).status).toBe(400);
  });
});

describe('errors', () => {
  it('answers 400 when a list arrives where one value belongs', async () => {
    const person = await addPerson('Asha');
    const answers = [
      await post('/services', { name: 'Shop', importance: ['High'] }),
      await post('/services', { name: 'Shop', safeDays: [5] }),
      await post('/access', { person: person.id, system: 'AWS', level: ['Read'] }),
      await get('/plan?protect=High&protect=High'),
      await get(`/impact?away=${person.id}&away=${person.id}`),
      await get(`/impact?away=${person.id}&days=1&days=2`),
    ];
    expect(answers.map((res) => res.status)).toEqual([400, 400, 400, 400, 400, 400]);
  });

  it('answers 400 for broken JSON and an id that is not an id', async () => {
    const broken = await request(app)
      .post('/api/people')
      .set(headers)
      .set('Content-Type', 'application/json')
      .send('{"name":');
    expect(broken.status).toBe(400);
    expect((await remove('/people/abc')).status).toBe(400);
  });

  it('answers 404 for an unknown address', async () => {
    expect((await get('/nothing-here')).status).toBe(404);
  });

  it('hides the details of an unexpected error', async () => {
    vi.spyOn(Person, 'find').mockImplementation(() => {
      throw new Error('secret database detail');
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await get('/team');
    vi.restoreAllMocks();

    expect(res.status).toBe(500);
    expect(res.body.message).toBe('Something went wrong on the server');
  });
});

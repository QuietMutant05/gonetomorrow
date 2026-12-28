import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src/app.js';
import { mostActivePeople, parseRepoLink } from '../src/github.js';
import { Person } from '../src/models/Person.js';
import { clearTestDb, closeTestDb, openTestDb, registerUser } from './testDb.js';

// A commit in the shape that GitHub's API sends it.
function commitBy(login, type = 'User') {
  return {
    author: { login, type },
    commit: { author: { name: login, email: `${login}@example.com` } },
  };
}

describe('parseRepoLink', () => {
  it('reads full links and the short form', () => {
    const expected = { owner: 'expressjs', repo: 'express' };
    expect(parseRepoLink('https://github.com/expressjs/express')).toEqual(expected);
    expect(parseRepoLink('https://github.com/expressjs/express.git')).toEqual(expected);
    expect(parseRepoLink('https://github.com/expressjs/express/tree/master/lib')).toEqual(expected);
    expect(parseRepoLink(' expressjs/express ')).toEqual(expected);
  });

  it('refuses other sites and other text', () => {
    expect(parseRepoLink('https://example.com/expressjs/express')).toBe(null);
    expect(parseRepoLink('https://github.com.example.com/a/b')).toBe(null);
    expect(parseRepoLink('hello')).toBe(null);
  });
});

describe('mostActivePeople', () => {
  it('puts the most active first, keeps three and leaves out bots', () => {
    const commits = ['ben', 'ana', 'ana', 'cy', 'cy', 'cy', 'dia'].map((login) => commitBy(login));
    commits.push(commitBy('dependabot[bot]', 'Bot'));
    expect(mostActivePeople(commits)).toEqual(['cy', 'ana', 'ben']);
  });

  it('uses the name on the commit when there is no GitHub account', () => {
    expect(mostActivePeople([{ author: null, commit: { author: { name: 'Ana' } } }])).toEqual([
      'Ana',
    ]);
  });
});

describe('the GitHub routes', () => {
  let headers;
  beforeAll(openTestDb);
  beforeEach(async () => {
    await clearTestDb();
    headers = await registerUser();
  });
  afterEach(() => vi.unstubAllGlobals());
  afterAll(closeTestDb);

  const lookUp = (link) =>
    request(app)
      .get(`/api/github?link=${encodeURIComponent(link)}`)
      .set(headers);

  it('suggests people for each folder, sends no emails and saves nothing', async () => {
    vi.stubGlobal('fetch', async (url) => {
      const answer = url.endsWith('/contents')
        ? [
            { name: 'server', type: 'dir' },
            { name: '.github', type: 'dir' },
            { name: 'README.md', type: 'file' },
          ]
        : [commitBy('ana'), commitBy('ana'), commitBy('ben')];
      return new Response(JSON.stringify(answer));
    });

    const res = await lookUp('https://github.com/acme/shop');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      repo: 'acme/shop',
      folders: [{ folder: 'server', people: ['ana', 'ben'] }],
      skippedFolders: 0,
    });
    expect(await Person.countDocuments()).toBe(0);
  });

  it('explains a missing repo, the hourly limit and an unreachable GitHub', async () => {
    vi.stubGlobal('fetch', async () => new Response('{}', { status: 404 }));
    expect((await lookUp('acme/shop')).status).toBe(404);

    vi.stubGlobal('fetch', async () => new Response('{}', { status: 403 }));
    expect((await lookUp('acme/shop')).status).toBe(429);

    vi.stubGlobal('fetch', async () => {
      throw new Error('no network');
    });
    const res = await lookUp('acme/shop');
    expect(res.status).toBe(502);
    expect(res.body.message).toContain('GitHub could not be reached');
  });

  it('adds the ticked folders, and adding them again makes no copies', async () => {
    const body = {
      services: [
        { name: 'server', people: ['ana', 'ben'] },
        { name: 'client', people: ['ana'] },
      ],
    };
    const add = () => request(app).post('/api/github/import').set(headers).send(body);
    expect((await add()).status).toBe(201);
    expect((await add()).status).toBe(201);

    const { body: team } = await request(app).get('/api/team').set(headers);
    expect(team.people.map((person) => person.name)).toEqual(['ana', 'ben']);
    expect(team.services.map((service) => [service.name, service.state])).toEqual([
      ['client', 'thin'],
      ['server', 'safe'],
    ]);
  });

  it('refuses an import with nobody ticked', async () => {
    const res = await request(app)
      .post('/api/github/import')
      .set(headers)
      .send({ services: [{ name: 'server', people: [] }] });
    expect(res.status).toBe(400);
  });
});

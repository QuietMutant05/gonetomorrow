import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { app } from '../src/app.js';
import { User } from '../src/models/User.js';
import { clearTestDb, closeTestDb, openTestDb, registerUser } from './testDb.js';

const asha = { name: 'Asha', email: 'asha@example.com', password: 'correct-horse' };

beforeAll(openTestDb);
beforeEach(clearTestDb);
afterAll(closeTestDb);

describe('POST /api/auth/register', () => {
  it('creates the user and returns a token', async () => {
    const res = await request(app).post('/api/auth/register').send(asha);

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com' });
  });

  it('stores a hash, never the password, and never sends the hash back', async () => {
    const res = await request(app).post('/api/auth/register').send(asha);

    const saved = await User.findOne({ email: asha.email }).select('+passwordHash');
    expect(saved.passwordHash).not.toContain(asha.password);
    expect(JSON.stringify(res.body)).not.toContain(saved.passwordHash);
  });

  it('refuses an email that is already registered, in any letter case', async () => {
    await request(app).post('/api/auth/register').send(asha);
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...asha, email: 'ASHA@example.com' });

    expect(res.status).toBe(409);
  });

  it('names each field that is wrong', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: ' ', email: 'nope', password: 'short' });

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.fieldErrors).sort()).toEqual(['email', 'name', 'password']);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => registerUser(asha.email));

  it('logs in with the right password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: asha.email, password: asha.password });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: asha.email, password: 'wrong-horse' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: asha.password });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownEmail.body);
  });

  it('refuses a MongoDB operator sent in place of a password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: asha.email, password: { $ne: null } });

    expect(res.status).toBe(400);
  });
});

describe('guessing passwords', () => {
  it('is stopped after 10 wrong tries', async () => {
    const tryLogin = () =>
      request(app).post('/api/auth/login').send({ email: asha.email, password: 'wrong-horse' });

    const first = await tryLogin();
    expect(first.status).toBe(401);
    for (let i = 0; i < 10; i += 1) await tryLogin();
    expect((await tryLogin()).status).toBe(429);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the logged-in user', async () => {
    const headers = await registerUser();
    const res = await request(app).get('/api/auth/me').set(headers);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('asha@example.com');
  });

  it('refuses a missing, forged or expired token', async () => {
    const forged = jwt.sign({ userId: 'x' }, 'another-secret');
    const expired = jwt.sign({ userId: 'x' }, 'only-for-tests', { expiresIn: -1 });

    const missing = await request(app).get('/api/auth/me');
    expect(missing.status).toBe(401);
    for (const token of [forged, expired]) {
      const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
      expect(res.status).toBe(401);
    }
  });
});

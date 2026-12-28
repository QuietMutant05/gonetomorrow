import mongoose from 'mongoose';
import request from 'supertest';
import { app } from '../src/app.js';
import { connectDb, disconnectDb } from '../src/db.js';

const uri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/gonetomorrow_test';

export async function openTestDb() {
  await connectDb(uri);
  // The tests delete everything between runs, so refuse any database not meant for that.
  if (!mongoose.connection.name.endsWith('_test')) {
    await disconnectDb();
    throw new Error('The test database name has to end in _test');
  }
}

export async function clearTestDb() {
  for (const model of Object.values(mongoose.models)) {
    await model.deleteMany({});
    await model.init(); // makes sure indexes, like the unique email, exist
  }
}

export const closeTestDb = disconnectDb;

// Registers a user and returns the header that logs their requests in.
export async function registerUser(email = 'asha@example.com') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Asha', email, password: 'correct-horse' });
  return { Authorization: `Bearer ${res.body.token}` };
}

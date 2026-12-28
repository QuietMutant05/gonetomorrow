import path from 'node:path';
import dotenv from 'dotenv';

// Load server/.env no matter which folder the command was run from.
dotenv.config({ path: path.join(import.meta.dirname, '../.env'), quiet: true });

export const config = {
  port: process.env.PORT || 4000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/gonetomorrow',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: '7d',
};

if (!config.jwtSecret) {
  throw new Error('JWT_SECRET is missing. Copy server/.env.example to server/.env and set it.');
}

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { httpError } from '../middleware/httpError.js';
import { User } from '../models/User.js';

function createToken(user) {
  return jwt.sign({ userId: user.id }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

// Only the fields the browser needs, so the password hash can never slip out.
function toPublicUser(user) {
  return { id: user.id, name: user.name, email: user.email };
}

// POST /api/auth/register
export async function register(req, res) {
  const { name, email, password } = req.body;
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash });
  res.status(201).json({ token: createToken(user), user: toPublicUser(user) });
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordIsRight = user && (await bcrypt.compare(password, user.passwordHash));

  // Same message for both cases, so nobody can use this to find out who has an account.
  if (!passwordIsRight) throw httpError(401, 'Wrong email or password');

  res.json({ token: createToken(user), user: toPublicUser(user) });
}

// GET /api/auth/me
export async function getCurrentUser(req, res) {
  const user = await User.findById(req.userId);
  if (!user) throw httpError(401, 'This account no longer exists');
  res.json({ user: toPublicUser(user) });
}

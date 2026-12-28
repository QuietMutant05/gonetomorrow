import { Router } from 'express';
import { getCurrentUser, login, register } from '../controllers/authController.js';
import { limitLogins, limitSignups } from '../middleware/limits.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { loginRules, registerRules } from '../validators/authValidators.js';

export const authRoutes = Router();

authRoutes.post('/register', registerRules, validate, limitSignups, register);
authRoutes.post('/login', loginRules, validate, limitLogins, login);
authRoutes.get('/me', requireAuth, getCurrentUser);

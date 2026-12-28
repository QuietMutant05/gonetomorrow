import { Router } from 'express';
import { getCurrentUser, login, register } from '../controllers/authController.js';
import { limitLogins } from '../middleware/limitLogins.js';
import { requireAuth } from '../middleware/requireAuth.js';
import { validate } from '../middleware/validate.js';
import { loginRules, registerRules } from '../validators/authValidators.js';

export const authRoutes = Router();

authRoutes.post('/register', registerRules, validate, register);
authRoutes.post('/login', limitLogins, loginRules, validate, login);
authRoutes.get('/me', requireAuth, getCurrentUser);

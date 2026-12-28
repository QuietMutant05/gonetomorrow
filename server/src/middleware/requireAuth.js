import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { httpError } from './httpError.js';

// Lets a request through only if it carries a valid log-in token.
// The browser sends it in a header: "Authorization: Bearer <token>".
export function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(httpError(401, 'Please log in'));
  }

  try {
    // verify throws if the token was changed, signed with another secret, or has expired.
    const payload = jwt.verify(token, config.jwtSecret);
    req.userId = payload.userId;
    next();
  } catch {
    next(httpError(401, 'Your session has expired, please log in again'));
  }
}

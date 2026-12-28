import { rateLimit } from 'express-rate-limit';

// At most 10 failed log-ins from one address in 15 minutes, so passwords can't be guessed quickly.
export const limitLogins = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { message: 'Too many wrong log-ins. Try again in 15 minutes.' },
});

import { rateLimit } from 'express-rate-limit';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

// At most 10 failed log-ins from one address, so passwords can't be guessed quickly.
export const limitLogins = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 10,
  skipSuccessfulRequests: true,
  message: { message: 'Too many wrong log-ins. Try again in 15 minutes.' },
});

// Hashing a password is slow on purpose, so too many sign-ups at once would keep the server busy.
export const limitSignups = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 100,
  message: { message: 'Too many new accounts. Try again in 15 minutes.' },
});

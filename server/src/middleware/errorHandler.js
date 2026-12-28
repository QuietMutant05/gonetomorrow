import { httpError } from './httpError.js';

export function notFoundHandler(req, res, next) {
  next(httpError(404, `No such address: ${req.method} ${req.originalUrl}`));
}

// Express knows this is the error handler because it takes four arguments,
// so `next` has to stay even though it isn't used.
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, req, res, next) {
  // MongoDB error 11000: a unique index refused the write. Email is our only unique field.
  if (error.code === 11000) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }

  const status = error.status || 500;
  if (status === 500) {
    // Not one of our own errors: keep the details in the server log and send a safe message.
    console.error(error);
    return res.status(status).json({ message: 'Something went wrong on the server' });
  }

  // fieldErrors is set by the validate middleware, for example { email: 'Enter a valid email' }.
  return res.status(status).json({ message: error.message, fieldErrors: error.fieldErrors });
}

import { validationResult } from 'express-validator';
import { httpError } from './httpError.js';

// Runs after a list of express-validator checks and stops the request if any failed.
export function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const error = httpError(400, 'Please fix the highlighted fields');
  error.fieldErrors = {};
  for (const problem of result.array({ onlyFirstError: true })) {
    error.fieldErrors[problem.path] = problem.msg;
  }
  next(error);
}

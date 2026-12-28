import { body } from 'express-validator';

export const registerRules = [
  body('name')
    .isString()
    .trim()
    .isLength({ min: 1, max: 60 })
    .withMessage('Name is required (60 characters at most)'),
  body('email').isString().trim().isEmail().withMessage('Enter a valid email').toLowerCase(),
  // bcrypt only reads the first 72 bytes of a password, so longer ones are refused.
  body('password')
    .isString()
    .custom((value) => value.length >= 8 && Buffer.byteLength(value) <= 72)
    .withMessage('Password must be 8 to 72 characters'),
];

export const loginRules = [
  body('email').isString().trim().isEmail().withMessage('Enter a valid email').toLowerCase(),
  body('password').isString().notEmpty().withMessage('Password is required'),
];

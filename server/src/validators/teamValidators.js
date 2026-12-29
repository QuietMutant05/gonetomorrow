import { body, param, query } from 'express-validator';
import { ACCESS_LEVELS, HISTORY_KINDS, IMPORTANCE_LEVELS } from '../constants.js';

function requiredText(field, label) {
  return body(field)
    .isString()
    .withMessage(`${label} is required`)
    .bail()
    .trim()
    .notEmpty()
    .withMessage(`${label} is required`)
    .isLength({ max: 60 })
    .withMessage(`${label} can have 60 characters at most`);
}

// A list of ids, such as the owners of a service. Leaving it out means an empty list.
function idList(field, label) {
  return [
    body(field)
      .default([])
      .isArray({ max: 200 })
      .withMessage(`${label} must be a list`)
      // The same id twice would count one person as two owners.
      .customSanitizer((ids) => (Array.isArray(ids) ? [...new Set(ids)] : ids)),
    body(`${field}.*`).isString().isMongoId().withMessage(`${label} has an id that isn't valid`),
  ];
}

export const idRule = param('id').isMongoId().withMessage('That is not a valid id');

export const personRules = [
  requiredText('name', 'Name'),
  body('role')
    .default('')
    .isString()
    .trim()
    .isLength({ max: 60 })
    .withMessage('Role can have 60 characters at most'),
];

export const serviceRules = [
  requiredText('name', 'Name'),
  body('importance')
    .default('Medium')
    .isString()
    .bail()
    .isIn(IMPORTANCE_LEVELS)
    .withMessage(`Importance must be one of: ${IMPORTANCE_LEVELS.join(', ')}`),
  ...idList('owners', 'Owners'),
  ...idList('dependsOn', 'Needed services'),
  body('safeDays')
    .default(0)
    .not()
    .isArray()
    .bail()
    .isInt({ min: 0, max: 365 })
    .withMessage('Days must be a whole number from 0 to 365')
    .toInt(),
];

export const accessRules = [
  body('person').isString().isMongoId().withMessage('Choose a person'),
  requiredText('system', 'System'),
  body('level')
    .default('Read')
    .isString()
    .bail()
    .isIn(ACCESS_LEVELS)
    .withMessage(`Level must be one of: ${ACCESS_LEVELS.join(', ')}`),
];

export const handoverRules = [
  body('service').isString().isMongoId().withMessage('Choose a service'),
  body('person').isString().isMongoId().withMessage('Choose a person'),
];

// Left out to get every kind.
export const historyRules = [
  query('kind')
    .optional()
    .isString()
    .bail()
    .isIn(HISTORY_KINDS)
    .withMessage(`Kind must be one of: ${HISTORY_KINDS.join(', ')}`),
];

// ?away=id1,id2: one or more MongoDB ids (24 characters each) with commas between them.
export const impactRules = [
  query('away')
    .isString()
    .bail()
    .matches(/^[a-f\d]{24}(,[a-f\d]{24}){0,19}$/i)
    .withMessage('Choose who is leaving'),
  // Left out when they leave for good.
  query('days')
    .optional()
    .isString()
    .bail()
    .isInt({ min: 1, max: 365 })
    .withMessage('Days must be a whole number from 1 to 365'),
];

export const planRules = [
  query('protect')
    .optional()
    .isString()
    .bail()
    .isIn(IMPORTANCE_LEVELS)
    .withMessage('Unknown importance'),
];

export const repoLinkRules = [
  query('link').isString().isLength({ min: 3, max: 300 }).withMessage('Paste a GitHub link'),
];

export const importRules = [
  body('services').isArray({ min: 1, max: 12 }).withMessage('Tick at least one person'),
  body('services.*.name').isString().trim().isLength({ min: 1, max: 60 }),
  body('services.*.people').isArray({ min: 1, max: 3 }),
  body('services.*.people.*').isString().trim().isLength({ min: 1, max: 60 }),
];

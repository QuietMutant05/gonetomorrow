// Keep these three lists the same as in server/src/constants.js.
export const IMPORTANCE_LEVELS = ['Low', 'Medium', 'High'];
export const ACCESS_LEVELS = ['Read', 'Write', 'Admin'];

export const HANDOVER_STEPS = [
  'Read how it works and where it runs',
  'Watch an owner make a normal change',
  'Make a change while an owner watches',
  'Fix a practice failure alone',
];

// The length of a holiday when you first pick "On holiday".
export const HOLIDAY_DAYS = 14;

// What each state of a service means, in words. The colours are in styles.css.
export const STATE_LABELS = {
  safe: 'Two or more people',
  thin: 'Only one person',
  waits: 'Can wait for them',
  hit: 'Needs one that is down',
  down: 'Nobody can run it',
};

// Keep these two lists the same as in server/src/constants.js.
export const IMPORTANCE_LEVELS = ['Low', 'Medium', 'High'];
export const ACCESS_LEVELS = ['Read', 'Write', 'Admin'];

// What each state of a service means, in words. The colours are in styles.css.
export const STATE_LABELS = {
  safe: 'Two or more people',
  thin: 'Only one person',
  down: 'Nobody can run it',
};

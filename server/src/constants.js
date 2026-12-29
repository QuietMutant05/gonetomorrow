// How much a service matters. The points decide how much it counts in the risk score.
export const IMPORTANCE_POINTS = { Low: 1, Medium: 2, High: 3 };
export const IMPORTANCE_LEVELS = Object.keys(IMPORTANCE_POINTS);

export const ACCESS_LEVELS = ['Read', 'Write', 'Admin'];

// What an entry in the history can be about.
export const HISTORY_KINDS = ['handover', 'access'];

// What a backup has to do before they count as someone who can run a service.
export const HANDOVER_STEPS = [
  'Read how it works and where it runs',
  'Watch an owner make a normal change',
  'Make a change while an owner watches',
  'Fix a practice failure alone',
];

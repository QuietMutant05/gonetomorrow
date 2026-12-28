// How much a service matters. The points decide how much it counts in the risk score.
export const IMPORTANCE_POINTS = { Low: 1, Medium: 2, High: 3 };
export const IMPORTANCE_LEVELS = Object.keys(IMPORTANCE_POINTS);

export const ACCESS_LEVELS = ['Read', 'Write', 'Admin'];

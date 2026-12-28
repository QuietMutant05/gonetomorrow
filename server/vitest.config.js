import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: { JWT_SECRET: 'only-for-tests' },
    // All test files share one database, so run them one after another.
    fileParallelism: false,
  },
});

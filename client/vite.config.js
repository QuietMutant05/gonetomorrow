import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: {
    // While developing, the page runs on port 5173 and the API on 4000.
    // This passes every /api request on, so the browser only ever talks to one address.
    proxy: { '/api': 'http://localhost:4000' },
  },
  test: { environment: 'jsdom' },
});

import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { authRoutes } from './routes/authRoutes.js';
import { teamRoutes } from './routes/teamRoutes.js';

export const app = express();

// Sets headers that make common attacks harder, such as loading scripts from other sites.
app.use(
  helmet({
    // Safari would otherwise ask for https on http://localhost and show an empty page.
    contentSecurityPolicy: { directives: { upgradeInsecureRequests: null } },
  }),
);
app.use(express.json({ limit: '20kb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});
app.use('/api/auth', authRoutes);
app.use('/api', teamRoutes);

// Any /api address that no route above answered.
app.use('/api', notFoundHandler);

// After `npm run build`, this server also serves the finished React app.
const clientDist = path.join(import.meta.dirname, '../../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  // React Router handles page addresses in the browser, so every page gets index.html.
  app.get('/{*page}', (req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Has to come last: Express sends every error thrown above to this function.
app.use(errorHandler);

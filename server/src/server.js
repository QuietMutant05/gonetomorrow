import { app } from './app.js';
import { config } from './config.js';
import { connectDb } from './db.js';

try {
  await connectDb(config.mongoUri);
  console.log('Connected to MongoDB');
} catch (error) {
  console.error(`Could not connect to MongoDB: ${error.message}`);
  console.error('Is MongoDB running, and is MONGODB_URI in server/.env right?');
  process.exit(1);
}

app.listen(config.port, (error) => {
  if (error) {
    console.error(`Could not start the server: ${error.message}`);
    process.exit(1);
  }
  console.log(`GoneTomorrow API running on http://localhost:${config.port}`);
});

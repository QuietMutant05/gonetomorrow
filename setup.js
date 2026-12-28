// npm run setup: makes server/.env from the example file, with a new random secret.
import { randomBytes } from 'node:crypto';
import fs from 'node:fs';

const target = 'server/.env';
if (fs.existsSync(target)) {
  console.log(`${target} is already there, so nothing was changed.`);
} else {
  const example = fs.readFileSync('server/.env.example', 'utf8');
  const secret = randomBytes(32).toString('hex');
  fs.writeFileSync(target, example.replace('JWT_SECRET=', `JWT_SECRET=${secret}`));
  console.log(`Made ${target} with a new secret. Next: npm run dev`);
}

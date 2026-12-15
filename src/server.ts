/** Starts the platform on localhost. Usage: npm start */

import { buildApp } from './app.js';
import { DEFAULT_DB_PATH, Store } from './store/db.js';

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '127.0.0.1';
const dbPath = process.env.DB_PATH ?? DEFAULT_DB_PATH;

const store = new Store(dbPath);
const { app } = buildApp({ store, logger: process.env.LOG === '1' });

await app.listen({ port, host });

const base = `http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`;
const { users } = store.counts();
console.log(`Astrology & Tarot is running at ${base}`);
console.log(`  Web chat:            ${base}/chat`);
console.log(`  WhatsApp simulator:  ${base}/sim`);
console.log(`  Webhook endpoint:    POST ${base}/webhooks/whatsapp`);
console.log(`  Database:            ${dbPath} (${users} users${users === 0 ? ', run "npm run seed" for demo data' : ''})`);

let closing = false;
async function shutdown(): Promise<void> {
  if (closing) return;
  closing = true;
  await app.close();
  store.close();
  process.exit(0);
}
process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());

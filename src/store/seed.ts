/**
 * Seed script: resets the database and fills it with made-up demo users.
 * Usage: npm run seed   (honors DB_PATH)
 */

import { DEFAULT_DB_PATH, Store } from './db.js';
import { seedDatabase } from './seed-data.js';

const dbPath = process.env.DB_PATH ?? DEFAULT_DB_PATH;
const store = new Store(dbPath);
const summary = seedDatabase(store);
store.close();

console.log(`Seeded ${dbPath}`);
console.log(`  ${summary.users} users, ${summary.charts} charts, ${summary.readings} readings, ${summary.messages} messages`);
console.log('Start the platform with: npm start');

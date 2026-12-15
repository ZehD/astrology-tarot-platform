/**
 * Demo data: resets the database and creates 20 made-up users (10 web,
 * 10 WhatsApp) with birth data, charts, readings and message history.
 *
 * Every user is created by running a scripted conversation through the real
 * channels and conversation core, so seeded data always matches what the app
 * itself would store. Data is deterministic: the same script gives the same
 * users, birth details and spread seeds on every run.
 */

import { handleWebMessage } from '../channels/web.js';
import { WhatsAppSimulator, buildInboundPayload, fictionalPhone } from '../channels/whatsapp-sim.js';
import { CITIES } from '../content/cities.js';
import { ConversationCore } from '../conversation/runner.js';
import { createRng } from '../tarot/shuffle.js';
import type { Store } from './db.js';

export const SEED_USER_COUNT = 20;

export interface SeedSummary {
  users: number;
  charts: number;
  readings: number;
  messages: number;
}

const pad = (n: number, width = 2) => String(n).padStart(width, '0');

export function seedDatabase(store: Store, options: { userCount?: number } = {}): SeedSummary {
  const userCount = options.userCount ?? SEED_USER_COUNT;
  store.reset();

  const rng = createRng('demo-data-v1');
  const pick = (n: number) => Math.floor(rng() * n);
  const newSeed = () => pick(0xffffffff).toString(16).padStart(8, '0');

  const core = new ConversationCore(store, { newSeed });
  const deps = { store, core };
  const whatsapp = new WhatsAppSimulator(deps);
  const half = Math.ceil(userCount / 2);

  for (let i = 1; i <= userCount; i++) {
    const displayName = `Demo User ${pad(i)}`;
    const date = `${1950 + pick(56)}-${pad(1 + pick(12))}-${pad(1 + pick(28))}`;
    const time = `${pad(pick(24))}:${pad(pick(12) * 5)}`;
    const cityNumber = 1 + pick(CITIES.length);

    const script = ['hi', date, time, String(cityNumber), 'yes', '1'];
    if (i % 2 === 0) script.push('3');
    if (i % 3 === 0) script.push('2');

    if (i <= half) {
      const sessionId = `seed-web-${pad(i)}`;
      store.createUser('web', sessionId, displayName);
      for (const line of script) handleWebMessage(deps, sessionId, line);
    } else {
      const phone = fictionalPhone(i - half);
      script.forEach((line, k) => {
        whatsapp.receive(buildInboundPayload(phone, line, { id: `seed-${pad(i)}-${pad(k)}`, name: displayName }));
      });
    }
  }

  return store.counts();
}

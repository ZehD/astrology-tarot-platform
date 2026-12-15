/** Builds the HTTP application. Kept apart from server.ts so tests can inject requests. */

import { readFileSync } from 'node:fs';
import Fastify, { type FastifyInstance } from 'fastify';
import { notFoundPage } from '../web/errors.js';
import { registerWebRoutes } from './channels/web.js';
import { WhatsAppSimulator, registerWhatsAppRoutes } from './channels/whatsapp-sim.js';
import { ConversationCore } from './conversation/runner.js';
import type { Store } from './store/db.js';

const STYLESHEET = readFileSync(new URL('../web/style.css', import.meta.url), 'utf8');

export interface AppOptions {
  store: Store;
  core?: ConversationCore;
  logger?: boolean;
}

export interface App {
  app: FastifyInstance;
  core: ConversationCore;
  whatsapp: WhatsAppSimulator;
}

export function buildApp(options: AppOptions): App {
  const app = Fastify({ logger: options.logger ?? false });
  const core = options.core ?? new ConversationCore(options.store);
  const deps = { store: options.store, core };
  const whatsapp = new WhatsAppSimulator(deps);

  app.addContentTypeParser('application/x-www-form-urlencoded', { parseAs: 'string', bodyLimit: 16_384 }, (_request, body, done) => {
    done(null, Object.fromEntries(new URLSearchParams(String(body))));
  });

  app.get('/static/style.css', async (_request, reply) => reply.type('text/css; charset=utf-8').send(STYLESHEET));
  app.get('/health', async () => ({ ok: true }));

  registerWebRoutes(app, deps);
  registerWhatsAppRoutes(app, deps, whatsapp);

  app.setNotFoundHandler((_request, reply) => {
    void reply.code(404).type('text/html; charset=utf-8').send(notFoundPage());
  });

  return { app, core, whatsapp };
}

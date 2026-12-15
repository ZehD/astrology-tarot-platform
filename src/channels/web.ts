/**
 * Web channel: a chat page bound to a cookie session, plus the chart, tarot
 * and media routes that both channels link to.
 */

import { randomUUID } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { isValidSeed } from '../conversation/intents.js';
import { renderSpread } from '../render/cards.js';
import { renderWheel } from '../render/wheel.js';
import type { MessageRecord } from '../store/db.js';
import { drawSpread, isSpreadId } from '../tarot/spreads.js';
import { chartPage } from '../../web/chart.js';
import { chatPage } from '../../web/chat.js';
import { notFoundPage } from '../../web/errors.js';
import { homePage, sunAndRising } from '../../web/home.js';
import { tarotIndexPage, tarotPage } from '../../web/tarot.js';
import { type ChannelDeps, formField, toStoredMessage } from './shared.js';

const SESSION_COOKIE = 'sid';
const SESSION_PATTERN = /^[A-Za-z0-9-]{8,64}$/;
const SEEDED_SESSION_PREFIX = 'seed-web-';

export function parseCookies(header: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!header) return cookies;
  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    try {
      cookies[name] = decodeURIComponent(value);
    } catch {
      cookies[name] = value;
    }
  }
  return cookies;
}

function readSession(request: FastifyRequest): string | null {
  const sid = parseCookies(request.headers.cookie)[SESSION_COOKIE];
  return sid && SESSION_PATTERN.test(sid) ? sid : null;
}

function writeSession(reply: FastifyReply, sid: string): void {
  reply.header('set-cookie', `${SESSION_COOKIE}=${encodeURIComponent(sid)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000`);
}

/** Record an inbound web message, run the core, and record its replies. */
export function handleWebMessage(deps: ChannelDeps, sessionId: string, text: string): MessageRecord[] {
  return deps.store.transaction(() => {
    const user = deps.store.findOrCreateUser('web', sessionId);
    deps.store.insertMessage({ userId: user.id, channel: 'web', direction: 'in', kind: 'text', body: text });
    const { outbound } = deps.core.handle('web', sessionId, text);
    return outbound.map((m) => deps.store.insertMessage(toStoredMessage(user.id, 'web', m)));
  });
}

function html(reply: FastifyReply, body: string, status = 200): FastifyReply {
  return reply.code(status).type('text/html; charset=utf-8').send(body);
}

function svg(reply: FastifyReply, body: string): FastifyReply {
  return reply.type('image/svg+xml; charset=utf-8').header('cache-control', 'no-cache').send(body);
}

export function registerWebRoutes(app: FastifyInstance, deps: ChannelDeps): void {
  const { store } = deps;

  app.get('/', async (_request, reply) => {
    const users = store.listUsers().map((user) => {
      const chartId = store.latestChartId(user.id);
      const record = chartId ? store.getChart(chartId) : null;
      const sun = record?.chart.bodies.find((b) => b.id === 'sun');
      return {
        user,
        chartId,
        sunAndRising: record && sun ? sunAndRising(sun.longitude, record.chart.ascendant.longitude) : null,
      };
    });
    return html(reply, homePage(users));
  });

  app.get('/chat', async (request, reply) => {
    let sid = readSession(request);
    if (!sid) {
      sid = randomUUID();
      writeSession(reply, sid);
    }
    const user = store.findUser('web', sid);
    const messages = user ? store.listMessages(user.id) : [];
    return html(reply, chatPage({ messages, displayName: user?.displayName ?? null }));
  });

  app.post('/chat', async (request, reply) => {
    const text = formField(request.body, 'text').trim();
    let sid = readSession(request);
    if (!sid) {
      sid = randomUUID();
      writeSession(reply, sid);
    }
    if (text) handleWebMessage(deps, sid, text);
    return reply.redirect('/chat#latest', 303);
  });

  app.post('/chat/new', async (_request, reply) => {
    writeSession(reply, randomUUID());
    return reply.redirect('/chat', 303);
  });

  // Demo convenience: continue the chat of a seeded, made-up web user.
  app.get<{ Params: { sid: string } }>('/chat/as/:sid', async (request, reply) => {
    const { sid } = request.params;
    if (!sid.startsWith(SEEDED_SESSION_PREFIX) || !SESSION_PATTERN.test(sid) || !store.findUser('web', sid)) {
      return html(reply, notFoundPage('Only seeded demo users can be opened this way.'), 404);
    }
    writeSession(reply, sid);
    return reply.redirect('/chat#latest', 303);
  });

  app.get<{ Params: { id: string } }>('/chart/:id', async (request, reply) => {
    const record = /^\d+$/.test(request.params.id) ? store.getChart(Number(request.params.id)) : null;
    if (!record) return html(reply, notFoundPage('No chart with that id.'), 404);
    return html(reply, chartPage(record));
  });

  app.get<{ Params: { file: string } }>('/media/charts/:file', async (request, reply) => {
    const match = /^(\d+)\.svg$/.exec(request.params.file);
    const record = match ? store.getChart(Number(match[1])) : null;
    if (!record) return html(reply, notFoundPage('No chart with that id.'), 404);
    return svg(reply, renderWheel(record.chart));
  });

  app.get('/tarot', async (_request, reply) => html(reply, tarotIndexPage()));

  app.get<{ Querystring: { spread?: string; seed?: string } }>('/tarot/draw', async (request, reply) => {
    const spread = request.query.spread ?? 'three';
    const seed = (request.query.seed ?? '').trim().toLowerCase();
    if (!isSpreadId(spread) || !isValidSeed(seed)) {
      return html(reply, tarotIndexPage('Seeds use lowercase letters, digits and hyphens (up to 40 characters).'), 400);
    }
    return reply.redirect(`/tarot/${spread}/${encodeURIComponent(seed)}`, 303);
  });

  app.get<{ Params: { spread: string; seed: string } }>('/tarot/:spread/:seed', async (request, reply) => {
    const { spread, seed } = request.params;
    if (!isSpreadId(spread) || !isValidSeed(seed)) return html(reply, notFoundPage('Unknown spread or invalid seed.'), 404);
    return html(reply, tarotPage(drawSpread(spread, seed)));
  });

  app.get<{ Params: { spread: string; file: string } }>('/media/tarot/:spread/:file', async (request, reply) => {
    const { spread, file } = request.params;
    const seed = file.endsWith('.svg') ? file.slice(0, -4) : '';
    if (!isSpreadId(spread) || !isValidSeed(seed)) return html(reply, notFoundPage('Unknown spread or invalid seed.'), 404);
    return svg(reply, renderSpread(drawSpread(spread, seed)));
  });
}

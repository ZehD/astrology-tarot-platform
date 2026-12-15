/**
 * End-to-end: the HTTP app over an in-memory SQLite database filled by the
 * seed script, exercised through Fastify's request injection.
 */

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type App, buildApp } from '../src/app.js';
import { buildInboundPayload, fictionalPhone } from '../src/channels/whatsapp-sim.js';
import { Store } from '../src/store/db.js';
import { seedDatabase } from '../src/store/seed-data.js';

let store: Store;
let server: App;

beforeAll(() => {
  store = new Store(':memory:');
  seedDatabase(store, { userCount: 4 }); // two web users, two WhatsApp users
  server = buildApp({ store });
});

afterAll(async () => {
  await server.app.close();
  store.close();
});

const lastMatch = (text: string, pattern: RegExp): string | undefined => [...text.matchAll(pattern)].pop()?.[0];

describe('web channel', () => {
  it('lets a seeded user ask for a chart and get an SVG wheel', async () => {
    const { app } = server;
    const cookie = 'sid=seed-web-01';

    const post = await app.inject({
      method: 'POST',
      url: '/chat',
      headers: { cookie, 'content-type': 'application/x-www-form-urlencoded' },
      payload: 'text=1',
    });
    expect(post.statusCode).toBe(303);
    expect(post.headers.location).toBe('/chat#latest');

    const page = await app.inject({ method: 'GET', url: '/chat', headers: { cookie } });
    expect(page.statusCode).toBe(200);
    expect(page.body).toContain('Chatting as Demo User 01');

    const imageUrl = lastMatch(page.body, /\/media\/charts\/\d+\.svg/g);
    expect(imageUrl).toBeDefined();

    const image = await app.inject({ method: 'GET', url: imageUrl! });
    expect(image.statusCode).toBe(200);
    expect(image.headers['content-type']).toMatch(/^image\/svg\+xml/);
    expect(image.body.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(image.body.trimEnd().endsWith('</svg>')).toBe(true);
    expect(image.body.match(/data-body="/g)).toHaveLength(10);
    expect(image.body).toContain('<title>Natal chart for');

    const chartPage = await app.inject({ method: 'GET', url: imageUrl!.replace('/media/charts/', '/chart/').replace('.svg', '') });
    expect(chartPage.statusCode).toBe(200);
    expect(chartPage.body).toContain('<h2>Positions</h2>');
    expect(chartPage.body).toMatch(/Sun in \w+, Moon in \w+, Ascendant in \w+\./);
  });

  it('runs the whole birth-data flow for a brand-new visitor', async () => {
    const { app } = server;
    const first = await app.inject({ method: 'GET', url: '/chat' });
    const setCookie = String(first.headers['set-cookie']);
    const cookie = setCookie.split(';')[0]!;
    expect(cookie).toMatch(/^sid=[0-9a-f-]{36}$/);

    for (const text of ['hello', '1992-11-03', '17:20', 'Rome', 'yes', '1']) {
      const res = await app.inject({
        method: 'POST',
        url: '/chat',
        headers: { cookie, 'content-type': 'application/x-www-form-urlencoded' },
        payload: new URLSearchParams({ text }).toString(),
      });
      expect(res.statusCode).toBe(303);
    }
    const page = await app.inject({ method: 'GET', url: '/chat', headers: { cookie } });
    expect(page.body).toContain('Saved! Your birth details are stored.');
    expect(page.body).toMatch(/\/media\/charts\/\d+\.svg/);
  });
});

describe('WhatsApp simulator', () => {
  it('accepts a webhook delivery and records the chart as an image message', async () => {
    const { app } = server;
    const phone = fictionalPhone(1); // seeded WhatsApp user
    const res = await app.inject({ method: 'POST', url: '/webhooks/whatsapp', payload: buildInboundPayload(phone, 'chart') });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ processed: 1, sent: 2 });

    const user = store.findUser('whatsapp', phone)!;
    const [image, next] = store.listMessages(user.id).slice(-2);
    expect(image).toMatchObject({ direction: 'out', kind: 'image' });
    expect(image!.mediaUrl).toMatch(/^\/media\/charts\/\d+\.svg$/);
    expect(next).toMatchObject({ direction: 'out', kind: 'text' });

    const svg = await app.inject({ method: 'GET', url: image!.mediaUrl! });
    expect(svg.headers['content-type']).toMatch(/^image\/svg\+xml/);
  });

  it('rejects payloads that do not match the webhook shape', async () => {
    const res = await server.app.inject({ method: 'POST', url: '/webhooks/whatsapp', payload: { messages: [{ id: 'x', from: 'not-a-phone', type: 'text' }] } });
    expect(res.statusCode).toBe(400);
  });

  it('runs the birth-data flow from the simulator page form', async () => {
    const { app } = server;
    const phone = '+12025550199';
    for (const text of ['hi', '1975-05-05', '05:05', '9', 'yes', '1']) {
      const res = await app.inject({
        method: 'POST',
        url: '/sim/send',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        payload: new URLSearchParams({ phone, text }).toString(),
      });
      expect(res.statusCode).toBe(303);
    }
    const page = await app.inject({ method: 'GET', url: `/sim?phone=${encodeURIComponent(phone)}` });
    expect(page.body).toContain('in Mumbai, India (UTC+5:30)');
    expect(page.body).toMatch(/<img class="msg-image" src="\/media\/charts\/\d+\.svg"/);
  });
});

describe('tarot by seed', () => {
  it('serves the same three-card spread for the same seed', async () => {
    const { app } = server;
    const a = await app.inject({ method: 'GET', url: '/tarot/three/abc123' });
    const b = await app.inject({ method: 'GET', url: '/tarot/three/abc123' });
    expect(a.statusCode).toBe(200);
    expect(a.body).toBe(b.body);
    expect(a.body).toContain('Two of Pentacles');
    const svg = await app.inject({ method: 'GET', url: '/media/tarot/three/abc123.svg' });
    expect(svg.headers['content-type']).toMatch(/^image\/svg\+xml/);
  });

  it('returns 404 for unknown spreads and malformed seeds', async () => {
    expect((await server.app.inject({ method: 'GET', url: '/tarot/five/abc' })).statusCode).toBe(404);
    expect((await server.app.inject({ method: 'GET', url: '/tarot/three/ABC%20DEF' })).statusCode).toBe(404);
  });
});

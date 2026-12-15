/**
 * WhatsApp simulator. Nothing here talks to a network: inbound messages
 * arrive at a local webhook-style endpoint, and replies go through a local
 * `send` function that records them as delivered.
 *
 * Out of scope for this version: retries, duplicate or out-of-order webhook
 * deliveries, signature checks and delivery receipts.
 */

import { randomBytes } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import type { OutboundMessage } from '../conversation/runner.js';
import type { MessageRecord } from '../store/db.js';
import { simulatorPage } from '../../web/simulator.js';
import { type ChannelDeps, formField, toStoredMessage } from './shared.js';

export interface WebhookMessage {
  id: string;
  from: string;
  timestamp?: string;
  type: string;
  text?: { body: string };
  profile?: { name?: string };
}

export interface WebhookPayload {
  messages: WebhookMessage[];
}

export const webhookBodySchema = {
  type: 'object',
  required: ['messages'],
  properties: {
    messages: {
      type: 'array',
      maxItems: 50,
      items: {
        type: 'object',
        required: ['id', 'from', 'type'],
        properties: {
          id: { type: 'string', minLength: 1, maxLength: 128 },
          from: { type: 'string', pattern: '^\\+?[0-9]{6,15}$' },
          timestamp: { type: 'string', maxLength: 32 },
          type: { type: 'string', maxLength: 32 },
          text: {
            type: 'object',
            required: ['body'],
            properties: { body: { type: 'string', maxLength: 4096 } },
          },
          profile: {
            type: 'object',
            properties: { name: { type: 'string', maxLength: 100 } },
          },
        },
      },
    },
  },
} as const;

/** Normalize to "+<digits>", or null if it is not 6-15 digits. */
export function normalizePhone(raw: string): string | null {
  const digits = raw.replace(/[\s()-]/g, '').replace(/^\+/, '');
  return /^[0-9]{6,15}$/.test(digits) ? `+${digits}` : null;
}

/** A made-up number in the 555-0100 to 555-0199 range reserved for fiction. */
export function fictionalPhone(suffix: number): string {
  return `+1202555${String(100 + (suffix % 100)).padStart(4, '0')}`;
}

export function buildInboundPayload(phone: string, text: string, options: { id?: string; name?: string; now?: Date } = {}): WebhookPayload {
  const message: WebhookMessage = {
    id: options.id ?? `sim-${randomBytes(6).toString('hex')}`,
    from: phone,
    timestamp: String(Math.floor((options.now ?? new Date()).getTime() / 1000)),
    type: 'text',
    text: { body: text },
  };
  if (options.name) message.profile = { name: options.name };
  return { messages: [message] };
}

export class WhatsAppSimulator {
  private lastPayloadJson: string | null = null;

  constructor(private readonly deps: ChannelDeps) {}

  get lastPayload(): string | null {
    return this.lastPayloadJson;
  }

  /** The local "send" function: records an outbound message as delivered. */
  send(to: string, message: OutboundMessage): MessageRecord {
    const user = this.deps.store.findUser('whatsapp', to);
    if (!user) throw new Error(`No WhatsApp user ${to}`);
    return this.deps.store.insertMessage(toStoredMessage(user.id, 'whatsapp', message));
  }

  /** Handle one webhook delivery. Returns how many messages were processed and sent. */
  receive(payload: WebhookPayload): { processed: number; sent: number } {
    this.lastPayloadJson = JSON.stringify(payload, null, 2);
    const { store, core } = this.deps;
    let processed = 0;
    let sent = 0;

    for (const message of payload.messages) {
      const phone = normalizePhone(message.from);
      if (!phone) continue;
      store.transaction(() => {
        const user = store.findOrCreateUser('whatsapp', phone, message.profile?.name ?? null);
        const text = message.type === 'text' && message.text ? message.text.body : null;
        store.insertMessage({
          userId: user.id,
          channel: 'whatsapp',
          direction: 'in',
          kind: 'text',
          body: text ?? `[${message.type} message]`,
          providerMessageId: message.id,
        });
        const outbound: OutboundMessage[] =
          text === null ? [{ kind: 'text', text: 'Sorry, I can only read text messages.' }] : core.handle('whatsapp', phone, text).outbound;
        for (const reply of outbound) {
          this.send(phone, reply);
          sent++;
        }
      });
      processed++;
    }
    return { processed, sent };
  }
}

export function registerWhatsAppRoutes(app: FastifyInstance, deps: ChannelDeps, sim: WhatsAppSimulator): void {
  app.post<{ Body: WebhookPayload }>('/webhooks/whatsapp', { schema: { body: webhookBodySchema } }, async (request) => {
    return sim.receive(request.body);
  });

  app.get<{ Querystring: { phone?: string } }>('/sim', async (request, reply) => {
    const requested = request.query.phone;
    const phone = requested ? normalizePhone(requested) : null;
    const user = phone ? deps.store.findUser('whatsapp', phone) : null;
    const page = simulatorPage({
      phone,
      suggestedPhone: phone ?? fictionalPhone(Math.floor(Math.random() * 100)),
      messages: user ? deps.store.listMessages(user.id) : [],
      threads: deps.store.listUsers('whatsapp'),
      lastPayload: sim.lastPayload,
      ...(requested && !phone ? { error: 'Phone numbers need 6 to 15 digits, with an optional leading +.' } : {}),
    });
    return reply.type('text/html; charset=utf-8').send(page);
  });

  app.post('/sim/send', async (request, reply) => {
    const phone = normalizePhone(formField(request.body, 'phone'));
    const text = formField(request.body, 'text').trim().slice(0, 4096);
    if (!phone) return reply.redirect('/sim', 303);
    if (text) sim.receive(buildInboundPayload(phone, text));
    return reply.redirect(`/sim?phone=${encodeURIComponent(phone)}#latest`, 303);
  });
}

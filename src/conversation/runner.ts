/**
 * Runs the state machine for one inbound message and carries out what it
 * asks for: saving birth details, building and storing charts, drawing
 * tarot spreads. Channels call `handle` and decide how to deliver the
 * resulting outbound messages.
 */

import { randomBytes } from 'node:crypto';
import { type BirthData, buildChart } from '../chart/model.js';
import { shortNatalReading, tarotReadingText } from '../content/reading.js';
import type { Channel, Store, UserRecord } from '../store/db.js';
import { type SpreadId, drawSpread } from '../tarot/spreads.js';
import { type Reply, type StepContext, step } from './machine.js';

export type OutboundMessage =
  | { kind: 'text'; text: string }
  | { kind: 'image'; caption: string; mediaUrl: string; linkUrl?: string };

export interface CoreOptions {
  now?: () => Date;
  newSeed?: () => string;
}

export const MAX_INPUT_LENGTH = 500;

export const chartImageUrl = (chartId: number): string => `/media/charts/${chartId}.svg`;
export const chartPageUrl = (chartId: number): string => `/chart/${chartId}`;
export const spreadImageUrl = (spread: SpreadId, seed: string): string => `/media/tarot/${spread}/${encodeURIComponent(seed)}.svg`;
export const spreadPageUrl = (spread: SpreadId, seed: string): string => `/tarot/${spread}/${encodeURIComponent(seed)}`;

export function randomSeed(): string {
  return randomBytes(4).toString('hex');
}

export class ConversationCore {
  private readonly now: () => Date;
  private readonly newSeed: () => string;

  constructor(
    private readonly store: Store,
    options: CoreOptions = {},
  ) {
    this.now = options.now ?? (() => new Date());
    this.newSeed = options.newSeed ?? randomSeed;
  }

  handle(channel: Channel, externalId: string, rawInput: string, displayName: string | null = null): { user: UserRecord; outbound: OutboundMessage[] } {
    const input = rawInput.slice(0, MAX_INPUT_LENGTH);
    const existing = this.store.findOrCreateUser(channel, externalId, displayName);
    const ctx: StepContext = {
      today: this.now().toISOString().slice(0, 10),
      userKey: `${channel === 'web' ? 'w' : 'wa'}${existing.id}`,
      newSeed: this.newSeed,
    };

    const result = step(existing.state, input, ctx);
    if (result.birth) this.store.saveBirth(existing.id, result.birth);
    this.store.updateState(existing.id, result.state);

    const user = this.store.getUser(existing.id)!;
    const outbound = result.replies.flatMap((reply) => this.deliver(user, reply));
    return { user, outbound };
  }

  private deliver(user: UserRecord, reply: Reply): OutboundMessage[] {
    switch (reply.kind) {
      case 'text':
        return [{ kind: 'text', text: reply.text }];

      case 'chart': {
        if (!user.birth) {
          return [{ kind: 'text', text: "I don't have your birth details yet. Type 'restart' to enter them." }];
        }
        const chartId = this.chartIdFor(user.id, user.birth);
        const record = this.store.getChart(chartId)!;
        return [
          {
            kind: 'image',
            caption: shortNatalReading(record.chart),
            mediaUrl: chartImageUrl(chartId),
            linkUrl: chartPageUrl(chartId),
          },
        ];
      }

      case 'tarot': {
        const reading = drawSpread(reply.spread, reply.seed);
        let text = tarotReadingText(reading);
        this.store.insertReading({
          userId: user.id,
          kind: reply.spread === 'single' ? 'daily_tarot' : 'three_card',
          seed: reply.seed,
          text,
        });
        if (reply.spread === 'three') text += `\nTo draw this spread again, reply: spread ${reply.seed}`;
        return [
          {
            kind: 'image',
            caption: text,
            mediaUrl: spreadImageUrl(reply.spread, reply.seed),
            linkUrl: spreadPageUrl(reply.spread, reply.seed),
          },
        ];
      }
    }
  }

  /** Reuse the stored chart for these birth details, or build and store a new one. */
  private chartIdFor(userId: number, birth: BirthData): number {
    const existing = this.store.findChartForBirth(userId, birth);
    if (existing !== null) return existing;
    const chart = buildChart(birth);
    const chartId = this.store.insertChart(userId, chart);
    this.store.insertReading({ userId, kind: 'natal', chartId, text: shortNatalReading(chart) });
    return chartId;
  }
}

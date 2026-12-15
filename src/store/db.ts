/**
 * SQLite storage through Node's built-in `node:sqlite` module (no native
 * dependency to compile). The database is a single local file.
 */

import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { BirthData, Chart } from '../chart/model.js';
import { findCityById } from '../content/cities.js';
import { type ConversationState, INITIAL_STATE } from '../conversation/machine.js';

export type Channel = 'web' | 'whatsapp';
export type ReadingKind = 'natal' | 'daily_tarot' | 'three_card';

export const DEFAULT_DB_PATH = resolve('data', 'app.db');

const SCHEMA = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
const TABLES = ['messages', 'readings', 'charts', 'users'] as const;

export interface UserRecord {
  id: number;
  channel: Channel;
  externalId: string;
  displayName: string | null;
  birth: BirthData | null;
  state: ConversationState;
  createdAt: string;
}

export interface ChartRecord {
  id: number;
  userId: number;
  chart: Chart;
  createdAt: string;
}

export interface ReadingRecord {
  id: number;
  userId: number;
  kind: ReadingKind;
  chartId: number | null;
  seed: string | null;
  text: string;
  createdAt: string;
}

export interface MessageRecord {
  id: number;
  userId: number;
  channel: Channel;
  direction: 'in' | 'out';
  kind: 'text' | 'image';
  body: string;
  mediaUrl: string | null;
  linkUrl: string | null;
  providerMessageId: string | null;
  createdAt: string;
}

export type NewMessage = Omit<MessageRecord, 'id' | 'createdAt' | 'mediaUrl' | 'linkUrl' | 'providerMessageId'> & {
  mediaUrl?: string | null;
  linkUrl?: string | null;
  providerMessageId?: string | null;
};

type Row = Record<string, unknown>;

const str = (v: unknown): string => String(v);
const strOrNull = (v: unknown): string | null => (v === null || v === undefined ? null : String(v));

function parseState(json: unknown): ConversationState {
  try {
    const value = JSON.parse(String(json)) as ConversationState;
    return value && typeof value === 'object' && 'step' in value ? value : INITIAL_STATE;
  } catch {
    return INITIAL_STATE;
  }
}

function toUser(row: Row): UserRecord {
  const place = row.birth_place_id ? findCityById(str(row.birth_place_id)) : undefined;
  const birth =
    row.birth_date && row.birth_time && place ? { date: str(row.birth_date), time: str(row.birth_time), place } : null;
  return {
    id: Number(row.id),
    channel: str(row.channel) as Channel,
    externalId: str(row.external_id),
    displayName: strOrNull(row.display_name),
    birth,
    state: parseState(row.conversation_state),
    createdAt: str(row.created_at),
  };
}

function toMessage(row: Row): MessageRecord {
  return {
    id: Number(row.id),
    userId: Number(row.user_id),
    channel: str(row.channel) as Channel,
    direction: str(row.direction) as 'in' | 'out',
    kind: str(row.kind) as 'text' | 'image',
    body: str(row.body),
    mediaUrl: strOrNull(row.media_url),
    linkUrl: strOrNull(row.link_url),
    providerMessageId: strOrNull(row.provider_message_id),
    createdAt: str(row.created_at),
  };
}

function toReading(row: Row): ReadingRecord {
  return {
    id: Number(row.id),
    userId: Number(row.user_id),
    kind: str(row.kind) as ReadingKind,
    chartId: row.chart_id === null ? null : Number(row.chart_id),
    seed: strOrNull(row.seed),
    text: str(row.text),
    createdAt: str(row.created_at),
  };
}

export class Store {
  readonly db: DatabaseSync;
  private readonly now: () => Date;

  constructor(path: string = DEFAULT_DB_PATH, options: { now?: () => Date } = {}) {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.now = options.now ?? (() => new Date());
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec(SCHEMA);
  }

  close(): void {
    this.db.close();
  }

  /** Run fn inside a transaction; roll back if it throws. Not reentrant. */
  transaction<T>(fn: () => T): T {
    this.db.exec('BEGIN');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }

  /** Drop every table and recreate the schema. Used by the seed script. */
  reset(): void {
    for (const table of TABLES) this.db.exec(`DROP TABLE IF EXISTS ${table};`);
    this.db.exec(SCHEMA);
  }

  private timestamp(): string {
    return this.now().toISOString();
  }

  // Users

  findUser(channel: Channel, externalId: string): UserRecord | null {
    const row = this.db.prepare('SELECT * FROM users WHERE channel = ? AND external_id = ?').get(channel, externalId);
    return row ? toUser(row as Row) : null;
  }

  getUser(id: number): UserRecord | null {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    return row ? toUser(row as Row) : null;
  }

  createUser(channel: Channel, externalId: string, displayName: string | null = null): UserRecord {
    const ts = this.timestamp();
    const result = this.db
      .prepare(
        'INSERT INTO users (channel, external_id, display_name, conversation_state, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(channel, externalId, displayName, JSON.stringify(INITIAL_STATE), ts, ts);
    return this.getUser(Number(result.lastInsertRowid))!;
  }

  findOrCreateUser(channel: Channel, externalId: string, displayName: string | null = null): UserRecord {
    return this.findUser(channel, externalId) ?? this.createUser(channel, externalId, displayName);
  }

  listUsers(channel?: Channel): UserRecord[] {
    const rows = channel
      ? this.db.prepare('SELECT * FROM users WHERE channel = ? ORDER BY id').all(channel)
      : this.db.prepare('SELECT * FROM users ORDER BY id').all();
    return rows.map((r) => toUser(r as Row));
  }

  updateState(userId: number, state: ConversationState): void {
    this.db
      .prepare('UPDATE users SET conversation_state = ?, updated_at = ? WHERE id = ?')
      .run(JSON.stringify(state), this.timestamp(), userId);
  }

  saveBirth(userId: number, birth: { date: string; time: string; placeId: string }): void {
    this.db
      .prepare('UPDATE users SET birth_date = ?, birth_time = ?, birth_place_id = ?, updated_at = ? WHERE id = ?')
      .run(birth.date, birth.time, birth.placeId, this.timestamp(), userId);
  }

  // Charts

  insertChart(userId: number, chart: Chart): number {
    const result = this.db
      .prepare(
        'INSERT INTO charts (user_id, birth_date, birth_time, birth_place_id, utc, data, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      )
      .run(userId, chart.birth.date, chart.birth.time, chart.birth.place.id, chart.utc, JSON.stringify(chart), this.timestamp());
    return Number(result.lastInsertRowid);
  }

  getChart(id: number): ChartRecord | null {
    const row = this.db.prepare('SELECT * FROM charts WHERE id = ?').get(id) as Row | undefined;
    if (!row) return null;
    return { id: Number(row.id), userId: Number(row.user_id), chart: JSON.parse(str(row.data)) as Chart, createdAt: str(row.created_at) };
  }

  /** The most recent chart for this user and these exact birth details, if any. */
  findChartForBirth(userId: number, birth: BirthData): number | null {
    const row = this.db
      .prepare(
        'SELECT id FROM charts WHERE user_id = ? AND birth_date = ? AND birth_time = ? AND birth_place_id = ? ORDER BY id DESC LIMIT 1',
      )
      .get(userId, birth.date, birth.time, birth.place.id) as Row | undefined;
    return row ? Number(row.id) : null;
  }

  latestChartId(userId: number): number | null {
    const row = this.db.prepare('SELECT id FROM charts WHERE user_id = ? ORDER BY id DESC LIMIT 1').get(userId) as Row | undefined;
    return row ? Number(row.id) : null;
  }

  // Readings

  insertReading(reading: { userId: number; kind: ReadingKind; chartId?: number | null; seed?: string | null; text: string }): number {
    const result = this.db
      .prepare('INSERT INTO readings (user_id, kind, chart_id, seed, text, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(reading.userId, reading.kind, reading.chartId ?? null, reading.seed ?? null, reading.text, this.timestamp());
    return Number(result.lastInsertRowid);
  }

  listReadings(userId: number): ReadingRecord[] {
    return this.db
      .prepare('SELECT * FROM readings WHERE user_id = ? ORDER BY id')
      .all(userId)
      .map((r) => toReading(r as Row));
  }

  // Messages

  insertMessage(message: NewMessage): MessageRecord {
    const result = this.db
      .prepare(
        'INSERT INTO messages (user_id, channel, direction, kind, body, media_url, link_url, provider_message_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .run(
        message.userId,
        message.channel,
        message.direction,
        message.kind,
        message.body,
        message.mediaUrl ?? null,
        message.linkUrl ?? null,
        message.providerMessageId ?? null,
        this.timestamp(),
      );
    const row = this.db.prepare('SELECT * FROM messages WHERE id = ?').get(Number(result.lastInsertRowid));
    return toMessage(row as Row);
  }

  /** The most recent messages for a user, oldest first. */
  listMessages(userId: number, limit = 200): MessageRecord[] {
    return this.db
      .prepare('SELECT * FROM (SELECT * FROM messages WHERE user_id = ? ORDER BY id DESC LIMIT ?) ORDER BY id')
      .all(userId, limit)
      .map((r) => toMessage(r as Row));
  }

  counts(): Record<(typeof TABLES)[number], number> {
    const count = (table: string) => Number((this.db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get() as Row).n);
    return { users: count('users'), charts: count('charts'), readings: count('readings'), messages: count('messages') };
  }
}

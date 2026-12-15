/**
 * The conversation core shared by every channel: a deterministic state
 * machine. `step` is a pure function of (state, input, context). It returns
 * the next state and an ordered list of replies; producing charts, drawing
 * cards and storing anything is left to the runner.
 */

import { CITIES, type City, findCityById, formatUtcOffset } from '../content/cities.js';
import type { SpreadId } from '../tarot/spreads.js';
import {
  isHelpCommand,
  isRestartCommand,
  matchCity,
  matchMenuIntent,
  parseDateInput,
  parseTimeInput,
  parseYesNo,
} from './intents.js';

export type ConversationState =
  | { step: 'new' }
  | { step: 'ask_date' }
  | { step: 'ask_time'; date: string }
  | { step: 'ask_place'; date: string; time: string }
  | { step: 'confirm'; date: string; time: string; placeId: string }
  | { step: 'menu' };

export type Reply =
  | { kind: 'text'; text: string }
  /** Deliver the user's natal chart (wheel image and short reading). */
  | { kind: 'chart' }
  /** Draw and deliver a tarot spread from this seed. */
  | { kind: 'tarot'; spread: SpreadId; seed: string };

export interface BirthSelection {
  date: string;
  time: string;
  placeId: string;
}

export interface StepContext {
  /** Today's date as YYYY-MM-DD, used for the daily card. */
  today: string;
  /** A stable key for the user, so each user gets their own daily card. */
  userKey: string;
  /** Source of fresh seeds for new spreads. */
  newSeed: () => string;
}

export interface StepResult {
  state: ConversationState;
  replies: Reply[];
  /** Set when the user has just confirmed new birth details. */
  birth?: BirthSelection;
}

export const INITIAL_STATE: ConversationState = { step: 'new' };

export const TEXT = {
  greeting: 'Hi! I can draw your natal chart and read tarot cards for you. Every reading comes from a fixed library of texts written for this app.',
  askDate: 'First, what is your birth date? Use YYYY-MM-DD, for example 1990-07-14.',
  badDate: "I couldn't read that date. Please use YYYY-MM-DD, for example 1990-07-14.",
  dateOutOfRange: 'This version supports birth dates from 1800 to 2050. Please enter a date in that range.',
  askTime: 'What time were you born? Use 24-hour local time as HH:MM, for example 08:30. If you are not sure, 12:00 is a common guess.',
  badTime: "I couldn't read that time. Please use HH:MM in 24-hour format, for example 08:30 or 21:15.",
  badPlace: "I don't have that place in my list. Reply with one of these numbers:",
  confirmRetry: 'Please reply yes to save these details, or no to enter them again.',
  saved: 'Saved! Your birth details are stored.',
  restart: "Let's start over.",
  unknown: "Sorry, I didn't understand that.",
  menu: ['What would you like to do?', '1. My chart', '2. Daily tarot', '3. Three-card spread', '4. Help'].join('\n'),
  next: 'What next? Reply 1 (chart), 2 (daily tarot), 3 (three-card spread) or 4 (help).',
  help: [
    'Reply with a number or a keyword:',
    "1 or 'chart': your natal chart wheel and a short reading",
    "2 or 'daily': one tarot card for today (the same card all day)",
    "3 or 'spread': a past, present and future spread with a new seed",
    "'spread <seed>': draw the spread for an earlier seed again",
    "4 or 'help': this message",
    "'restart': enter new birth details",
  ].join('\n'),
} as const;

export function cityListText(cities: readonly City[] = CITIES): string {
  return cities.map((c, i) => `${i + 1}. ${c.name}, ${c.country}`).join('\n');
}

export function askPlaceText(): string {
  return `Where were you born? Reply with a number or a city name:\n${cityListText()}`;
}

export function confirmText(date: string, time: string, city: City): string {
  return `Please check: born on ${date} at ${time} in ${city.name}, ${city.country} (${formatUtcOffset(city.utcOffsetMinutes)}). Is that right? Reply yes or no.`;
}

export function dailySeed(today: string, userKey: string): string {
  return `day-${today}-${userKey}`;
}

const text = (t: string): Reply => ({ kind: 'text', text: t });

/** Contextual help while birth details are being collected. */
function helpFor(state: ConversationState): Reply[] {
  const intro = text("I need your birth date, time and place to draw your chart. You can type 'restart' at any time.");
  switch (state.step) {
    case 'new':
    case 'ask_date':
      return [intro, text(TEXT.askDate)];
    case 'ask_time':
      return [intro, text(TEXT.askTime)];
    case 'ask_place':
      return [intro, text(askPlaceText())];
    case 'confirm': {
      const city = findCityById(state.placeId);
      return city ? [intro, text(confirmText(state.date, state.time, city))] : [intro, text(TEXT.askDate)];
    }
    case 'menu':
      return [text(TEXT.help)];
  }
}

export function step(state: ConversationState, input: string, ctx: StepContext): StepResult {
  if (isRestartCommand(input)) {
    return { state: { step: 'ask_date' }, replies: [text(TEXT.restart), text(TEXT.askDate)] };
  }
  if (state.step !== 'menu' && isHelpCommand(input)) {
    return { state, replies: helpFor(state) };
  }

  switch (state.step) {
    case 'new':
      return { state: { step: 'ask_date' }, replies: [text(TEXT.greeting), text(TEXT.askDate)] };

    case 'ask_date': {
      const parsed = parseDateInput(input);
      if (!parsed.ok) {
        return { state, replies: [text(parsed.reason === 'range' ? TEXT.dateOutOfRange : TEXT.badDate)] };
      }
      return { state: { step: 'ask_time', date: parsed.date }, replies: [text(TEXT.askTime)] };
    }

    case 'ask_time': {
      const time = parseTimeInput(input);
      if (!time) return { state, replies: [text(TEXT.badTime)] };
      return { state: { step: 'ask_place', date: state.date, time }, replies: [text(askPlaceText())] };
    }

    case 'ask_place': {
      const city = matchCity(input);
      if (!city) return { state, replies: [text(`${TEXT.badPlace}\n${cityListText()}`)] };
      return {
        state: { step: 'confirm', date: state.date, time: state.time, placeId: city.id },
        replies: [text(confirmText(state.date, state.time, city))],
      };
    }

    case 'confirm': {
      const answer = parseYesNo(input);
      if (answer === 'yes') {
        return {
          state: { step: 'menu' },
          replies: [text(TEXT.saved), text(TEXT.menu)],
          birth: { date: state.date, time: state.time, placeId: state.placeId },
        };
      }
      if (answer === 'no') {
        return { state: { step: 'ask_date' }, replies: [text("No problem, let's try again."), text(TEXT.askDate)] };
      }
      return { state, replies: [text(TEXT.confirmRetry)] };
    }

    case 'menu': {
      const intent = matchMenuIntent(input);
      if (!intent) return { state, replies: [text(TEXT.unknown), text(TEXT.menu)] };
      switch (intent.type) {
        case 'chart':
          return { state, replies: [{ kind: 'chart' }, text(TEXT.next)] };
        case 'daily':
          return { state, replies: [{ kind: 'tarot', spread: 'single', seed: dailySeed(ctx.today, ctx.userKey) }, text(TEXT.next)] };
        case 'three':
          return { state, replies: [{ kind: 'tarot', spread: 'three', seed: intent.seed ?? ctx.newSeed() }, text(TEXT.next)] };
        case 'help':
          return { state, replies: [text(TEXT.help)] };
        case 'menu':
          return { state, replies: [text(TEXT.menu)] };
      }
    }
  }
}

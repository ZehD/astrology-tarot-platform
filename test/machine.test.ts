import { describe, expect, it } from 'vitest';
import { matchCity, matchMenuIntent, parseDateInput, parseTimeInput } from '../src/conversation/intents.js';
import { type ConversationState, type Reply, type StepContext, TEXT, step } from '../src/conversation/machine.js';

const ctx: StepContext = { today: '2026-01-15', userKey: 'w7', newSeed: () => 'fresh-seed' };

/** Feed several inputs and return the final state and every reply. */
function run(inputs: string[], start: ConversationState = { step: 'new' }) {
  let state = start;
  const replies: Reply[] = [];
  let birth;
  for (const input of inputs) {
    const result = step(state, input, ctx);
    state = result.state;
    replies.push(...result.replies);
    birth = result.birth ?? birth;
  }
  return { state, replies, birth };
}

const texts = (replies: Reply[]) => replies.flatMap((r) => (r.kind === 'text' ? [r.text] : []));

describe('birth data flow', () => {
  it('greets, collects date, time and place, confirms and shows the menu', () => {
    let result = step({ step: 'new' }, 'hello', ctx);
    expect(result.state).toEqual({ step: 'ask_date' });
    expect(texts(result.replies)).toEqual([TEXT.greeting, TEXT.askDate]);

    result = step(result.state, '1990-07-14', ctx);
    expect(result.state).toEqual({ step: 'ask_time', date: '1990-07-14' });

    result = step(result.state, '8:30', ctx);
    expect(result.state).toEqual({ step: 'ask_place', date: '1990-07-14', time: '08:30' });
    expect(texts(result.replies)[0]).toContain('2. Lisbon, Portugal');

    result = step(result.state, '2', ctx);
    expect(result.state).toEqual({ step: 'confirm', date: '1990-07-14', time: '08:30', placeId: 'lisbon' });
    expect(texts(result.replies)[0]).toBe('Please check: born on 1990-07-14 at 08:30 in Lisbon, Portugal (UTC+0). Is that right? Reply yes or no.');

    result = step(result.state, 'YES', ctx);
    expect(result.state).toEqual({ step: 'menu' });
    expect(result.birth).toEqual({ date: '1990-07-14', time: '08:30', placeId: 'lisbon' });
    expect(texts(result.replies)).toEqual([TEXT.saved, TEXT.menu]);
  });

  it('asks again on an invalid or out-of-range date', () => {
    expect(texts(step({ step: 'ask_date' }, 'July 14', ctx).replies)).toEqual([TEXT.badDate]);
    expect(texts(step({ step: 'ask_date' }, '1990-02-30', ctx).replies)).toEqual([TEXT.badDate]);
    expect(texts(step({ step: 'ask_date' }, '1700-01-01', ctx).replies)).toEqual([TEXT.dateOutOfRange]);
    expect(step({ step: 'ask_date' }, 'July 14', ctx).state).toEqual({ step: 'ask_date' });
  });

  it('asks again on an invalid time or unknown place', () => {
    expect(step({ step: 'ask_time', date: '1990-07-14' }, '25:00', ctx).replies).toEqual([{ kind: 'text', text: TEXT.badTime }]);
    const place = step({ step: 'ask_place', date: '1990-07-14', time: '08:30' }, 'Atlantis', ctx);
    expect(place.state.step).toBe('ask_place');
    expect(texts(place.replies)[0]).toContain(TEXT.badPlace);
  });

  it('starts over when the user rejects the confirmation', () => {
    const result = step({ step: 'confirm', date: '1990-07-14', time: '08:30', placeId: 'lisbon' }, 'no', ctx);
    expect(result.state).toEqual({ step: 'ask_date' });
    expect(result.birth).toBeUndefined();
  });

  it('repeats the confirmation question for anything but yes or no', () => {
    const state: ConversationState = { step: 'confirm', date: '1990-07-14', time: '08:30', placeId: 'lisbon' };
    expect(step(state, 'maybe', ctx)).toEqual({ state, replies: [{ kind: 'text', text: TEXT.confirmRetry }] });
  });

  it('gives contextual help without changing state', () => {
    const state: ConversationState = { step: 'ask_time', date: '1990-07-14' };
    const result = step(state, 'help', ctx);
    expect(result.state).toBe(state);
    expect(texts(result.replies)).toContain(TEXT.askTime);
  });

  it('restarts from any state', () => {
    for (const state of [{ step: 'menu' }, { step: 'ask_time', date: '2000-01-01' }] as ConversationState[]) {
      expect(step(state, 'restart', ctx).state).toEqual({ step: 'ask_date' });
    }
  });
});

describe('menu', () => {
  const menu: ConversationState = { step: 'menu' };

  it('matches options by number and by keyword', () => {
    expect(step(menu, '1', ctx).replies[0]).toEqual({ kind: 'chart' });
    expect(step(menu, 'My Chart', ctx).replies[0]).toEqual({ kind: 'chart' });
    expect(step(menu, '2', ctx).replies[0]).toEqual({ kind: 'tarot', spread: 'single', seed: 'day-2026-01-15-w7' });
    expect(step(menu, 'tarot', ctx).replies[0]).toEqual({ kind: 'tarot', spread: 'single', seed: 'day-2026-01-15-w7' });
    expect(step(menu, '3', ctx).replies[0]).toEqual({ kind: 'tarot', spread: 'three', seed: 'fresh-seed' });
    expect(step(menu, 'spread', ctx).replies[0]).toEqual({ kind: 'tarot', spread: 'three', seed: 'fresh-seed' });
    expect(texts(step(menu, '4', ctx).replies)).toEqual([TEXT.help]);
    expect(texts(step(menu, 'help', ctx).replies)).toEqual([TEXT.help]);
  });

  it('redraws a spread from a given seed', () => {
    expect(step(menu, 'spread abc123', ctx).replies[0]).toEqual({ kind: 'tarot', spread: 'three', seed: 'abc123' });
    expect(step(menu, '3 Abc123', ctx).replies[0]).toEqual({ kind: 'tarot', spread: 'three', seed: 'abc123' });
  });

  it('repeats the menu on unknown input and stays in the menu', () => {
    const result = step(menu, 'what is my horoscope?', ctx);
    expect(result.state).toEqual(menu);
    expect(texts(result.replies)).toEqual([TEXT.unknown, TEXT.menu]);
  });

  it('gives the same daily card all day', () => {
    const morning = step(menu, '2', ctx).replies[0];
    const evening = step(menu, 'daily tarot', ctx).replies[0];
    expect(evening).toEqual(morning);
  });
});

describe('determinism', () => {
  it('produces identical results for identical inputs', () => {
    const inputs = ['hi', '2001-09-09', '23:10', 'tokyo', 'yes', '1', '2', '3', 'nonsense'];
    expect(run(inputs)).toEqual(run(inputs));
  });
});

describe('input parsers', () => {
  it('parses dates with -, / or . separators', () => {
    expect(parseDateInput('1990-7-4')).toEqual({ ok: true, date: '1990-07-04' });
    expect(parseDateInput(' 1990/07/14 ')).toEqual({ ok: true, date: '1990-07-14' });
    expect(parseDateInput('14/07/1990')).toEqual({ ok: false, reason: 'format' });
  });

  it('parses 24-hour times', () => {
    expect(parseTimeInput('7:05')).toBe('07:05');
    expect(parseTimeInput('23h59')).toBe('23:59');
    expect(parseTimeInput('7pm')).toBeNull();
    expect(parseTimeInput('12:60')).toBeNull();
  });

  it('matches cities by number, exact name, accents and unique prefix', () => {
    expect(matchCity('1')?.id).toBe('london');
    expect(matchCity('0')).toBeNull();
    expect(matchCity('99')).toBeNull();
    expect(matchCity('SÃO PAULO')?.id).toBe('sao-paulo');
    expect(matchCity('sao paulo')?.id).toBe('sao-paulo');
    expect(matchCity('par')?.id).toBe('paris');
    expect(matchCity('lo')).toBeNull(); // too short
    expect(matchCity('l')).toBeNull();
  });

  it('only accepts well-formed seeds', () => {
    expect(matchMenuIntent('spread ../etc')).toBeNull();
    expect(matchMenuIntent('spread a b')).toBeNull();
  });
});

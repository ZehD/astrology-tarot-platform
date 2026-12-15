# Astrology & Tarot platform

A small, working platform for astrology and tarot readings over two channels: a web app and a local WhatsApp simulator. Both share one conversation core. A user gives a birth date, time and place and gets a natal chart drawn as a wheel, a short reading and tarot spreads.

Everything is computed and rendered in this repository:

- **Astronomy engine**: Julian dates, Kepler's equation, low-precision positions for the Sun, Moon and planets, and the Ascendant and Midheaven. No astronomy or astrology library is used.
- **Chart model**: zodiac signs, Whole Sign houses and the five major aspects with fixed orbs.
- **Renderer**: an SVG chart wheel and SVG tarot card faces. Planet and sign glyphs are stroked paths drawn in code; there are no fonts, glyph sets or card art.
- **Interpretation**: a content table with one short paragraph for each body in each sign, and one line per aspect type. Readings are assembled by lookup and templates.
- **Conversation**: a deterministic command and menu state machine. There is no AI or ML anywhere in the product.

## Requirements

- Node.js **22.13 or newer**. Storage uses the built-in `node:sqlite` module, so there is no native dependency to compile.
- npm.

No Docker, no accounts and no network access at runtime: nothing calls an outside API.

## Quick start

```bash
npm install
npm run seed     # creates data/app.db with 20 made-up users
npm start        # http://127.0.0.1:3000
```

Then open:

| Page | URL |
| --- | --- |
| Home and demo users | http://127.0.0.1:3000/ |
| Web chat | http://127.0.0.1:3000/chat |
| WhatsApp simulator | http://127.0.0.1:3000/sim |
| Tarot by seed | http://127.0.0.1:3000/tarot |

`npm start` also works without seeding; the database and its tables are created on first start.

### Configuration

| Variable | Default | Meaning |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port |
| `HOST` | `127.0.0.1` | Interface to listen on |
| `DB_PATH` | `data/app.db` | SQLite file (`npm run seed` honors it too) |
| `LOG` | unset | Set to `1` for Fastify request logs |

## Using it

### The conversation

Both channels run the same state machine (`src/conversation/machine.ts`):

1. Any first message gets a greeting and a question for the birth date (`YYYY-MM-DD`).
2. Birth time, local and 24-hour (`HH:MM`).
3. Birth place, picked by number or name from a built-in list of 16 cities, each with coordinates and a fixed UTC offset.
4. A confirmation (`yes` / `no`), then the menu:

```
1. My chart            -> chart wheel image + short reading
2. Daily tarot         -> one card, the same all day for each user
3. Three-card spread   -> past, present, future, with a new seed
4. Help
```

Input is matched by menu number or keyword (`chart`, `daily`, `tarot`, `spread`, `help`, `menu`). Unknown input repeats the menu. `restart` re-enters the birth details from any state, and `spread <seed>` redraws an earlier spread.

### Web channel

`/chat` is a plain HTML form bound to a cookie session. It works without client-side JavaScript; a few lines of inline script only scroll the thread and localize timestamps. Chart replies link to `/chart/:id`, which shows the SVG wheel, the positions table, the aspects table and the full reading.

Seeded web users can be opened from the home page (`/chat/as/seed-web-01`, for seeded users only).

### WhatsApp simulator

`/sim` shows a phone-style thread for a made-up number. Sending a message builds a webhook-style JSON payload and hands it to the same handler as the local webhook endpoint. Replies go through a local `send` function that records them in the `messages` table. Charts are delivered as image messages (the SVG).

You can also post to the endpoint directly:

```bash
curl -X POST http://127.0.0.1:3000/webhooks/whatsapp \
  -H 'content-type: application/json' \
  -d '{"messages":[{"id":"m1","from":"+12025550142","type":"text","text":{"body":"hi"}}]}'
# {"processed":1,"sent":2}
```

The payload is validated against a JSON schema; a malformed one gets a `400`. Seeded and suggested numbers use the 555-0100 to 555-0199 range, which is reserved for fiction.

### Reproducing a tarot spread

Every spread comes from a deck shuffled with a seed: an FNV-1a hash feeds a mulberry32 generator, which drives a Fisher-Yates shuffle and the card orientations. The same seed always gives the same cards in the same orientation:

- in a chat: reply `spread 7f3a9c21`;
- on the web: open `/tarot/three/7f3a9c21` (the image is at `/media/tarot/three/7f3a9c21.svg`).

## Tests

```bash
npm test           # Vitest: unit tests and end-to-end tests
npm run typecheck  # tsc --noEmit
```

- **Unit tests**: Julian dates (Meeus reference values), the Kepler solver, sidereal time, Ascendant and Midheaven, sign and Whole Sign house assignment, aspect detection, the seeded shuffle (including a pinned spread so seeds keep reproducing), and the conversation state machine.
- **End-to-end tests**: a seeded user asks for a chart in the web channel and gets an SVG back. Others cover a new visitor's full birth-data flow, a webhook delivery, schema rejection, the simulator form, and tarot reproducibility over HTTP. They run against an in-memory database filled by the seed script, through Fastify's request injection.

## How it works

### Astronomy engine (`src/astro`)

- `julian.ts`: Julian day from a UTC date and time (Meeus, chapter 7, Gregorian calendar), and local time to UTC with a fixed offset.
- `kepler.ts`: Newton-Raphson solver for `E - e sin E = M` and the true anomaly.
- `bodies.ts`: geocentric ecliptic longitudes.
  - Planets come from the mean Keplerian elements and century rates in E. M. Standish, *Keplerian Elements for Approximate Positions of the Major Planets* (JPL), table 1 (1800-2050). Each planet and the Earth-Moon barycenter are placed on their orbits, and their difference gives the geocentric longitude. A linear precession term then moves it from the J2000 equinox to the equinox of date (tropical zodiac).
  - The Moon comes from mean orbital elements (after P. Schlyter, *How to compute planetary positions*) and Kepler's equation, plus the three largest periodic terms: evection, variation and the annual equation.
- `angles.ts`: Greenwich and local mean sidereal time and mean obliquity (Meeus, chapters 12 and 22), and the Ascendant and Midheaven from the sidereal time, obliquity and latitude.

### Chart, rendering and content

- `src/chart`: signs, Whole Sign houses, and aspects (conjunction 8°, sextile 5°, square 7°, trine 7°, opposition 8°).
- `src/render`: `wheel.ts` (sign ring, ticks, house lines and numbers, ASC/MC axes, body glyphs with degree labels, aspect lines), `glyphs.ts` (path data for 10 bodies and 12 signs) and `cards.ts` (card faces and spreads).
- `src/tarot`: the 78-card deck with original short keywords, the seeded shuffle and the two spreads.
- `src/content`: the 120 body-in-sign paragraphs, the aspect lines, the city list and the reading assembler.

### Storage (`src/store`)

SQLite in one local file, with four tables: `users`, `charts`, `readings` and `messages` (see `schema.sql`). Web and WhatsApp users are separate accounts. The seed script creates its 20 users by running scripted conversations through the real channels, so the demo data matches what the app itself stores.

## Project layout

```
src/
  astro/          julian.ts, kepler.ts, bodies.ts, angles.ts, math.ts
  chart/          model.ts, zodiac.ts, houses.ts, aspects.ts
  render/         wheel.ts, glyphs.ts, cards.ts
  tarot/          deck.ts, shuffle.ts, spreads.ts
  content/        bodies-in-signs.ts, aspects.ts, cities.ts, reading.ts
  conversation/   machine.ts, intents.ts, runner.ts
  channels/       web.ts, whatsapp-sim.ts, shared.ts
  store/          db.ts, schema.sql, seed.ts, seed-data.ts
  app.ts          builds the Fastify app (used by tests)
  server.ts       starts it
web/              chat, chart, tarot, simulator and home pages; style.css
test/             Vitest suites
```

## Known limitations

This is a baseline. These limits are deliberate and known.

**Astronomy engine (positions and angles)**

- **Accuracy is about 1 degree for the planets and about 2 degrees for the Moon.** Positions come from mean orbital elements, not a full ephemeris. Spot checks against well-known events were well inside those limits, but no systematic accuracy testing against a reference ephemeris has been done.
- The planetary element table is published for **1800-2050**, so the conversation only accepts birth years in that range.
- Ignored: the difference between UT and dynamical time (delta T), nutation, aberration, light time, and planetary perturbations beyond the mean elements.
- The Moon uses only its three largest periodic terms.
- Only Gregorian calendar dates (from 1582-10-15) are supported.
- The Ascendant formula breaks down near the polar circles. There is no high-latitude handling; every built-in city lies between 35°S and 53°N.

**Chart wheel renderer**

- **Label placement is naive.** Every glyph and degree label sits at its own longitude, so **bodies within a few degrees of each other overlap** on dense charts (stelliums, or the Sun next to Mercury). There is no collision handling.
- Rendering is deterministic in practice, but byte-identical output is not guaranteed or checked.

**Chart model and birth data**

- Whole Sign houses only.
- Each city has one fixed UTC offset. Daylight saving time and historical time-zone changes are not modeled, so summer births in DST regions are off by an hour.
- Birth places are limited to the 16 built-in cities.

**Channels**

- The WhatsApp channel is a local simulator. It does not handle retries, duplicate or out-of-order webhook deliveries, signatures or delivery receipts. Real WhatsApp would not accept SVG images.
- A person's web and WhatsApp identities are separate accounts.
- There is no authentication: a web session is a random cookie. This is a local demo.

## Planned work (out of scope for this baseline)

- High-precision ephemeris from published series, with the full set of corrections.
- Placidus, Koch and other house systems, and high-latitude handling.
- A label and glyph placement solver that guarantees zero overlaps.
- Byte-identical rendering guarantees and hash checks.
- PDF reports.
- Transits, and searches for exact event times (aspects, stations, ingresses, eclipses).
- Linking one user across web and WhatsApp.
- Retries, duplicate and out-of-order webhook handling, fault injection and load simulation.
- Accuracy tests against a reference ephemeris.

## Data and content

- All users, birth data and messages are made up by the seed script ("Demo User 01" to "Demo User 20", phone numbers in the fictional 555-01xx range).
- The interpretation texts and tarot keywords are original short texts written for this project.
- No secrets, keys or tokens are needed or stored.

## License

[MIT](LICENSE)

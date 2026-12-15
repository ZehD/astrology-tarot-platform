-- SQLite schema. Applied on every start; all statements are idempotent.

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  channel TEXT NOT NULL CHECK (channel IN ('web', 'whatsapp')),
  -- Web: the session id from the cookie. WhatsApp: the phone number.
  external_id TEXT NOT NULL,
  display_name TEXT,
  birth_date TEXT,          -- YYYY-MM-DD, local civil date
  birth_time TEXT,          -- HH:MM, local civil time
  birth_place_id TEXT,      -- id from the built-in city list
  conversation_state TEXT NOT NULL,  -- JSON
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (channel, external_id)
);

CREATE TABLE IF NOT EXISTS charts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  birth_date TEXT NOT NULL,
  birth_time TEXT NOT NULL,
  birth_place_id TEXT NOT NULL,
  utc TEXT NOT NULL,
  data TEXT NOT NULL,       -- JSON of the computed chart
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS readings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('natal', 'daily_tarot', 'three_card')),
  chart_id INTEGER REFERENCES charts (id) ON DELETE SET NULL,
  seed TEXT,                -- tarot readings can be redrawn from this seed
  text TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('web', 'whatsapp')),
  direction TEXT NOT NULL CHECK (direction IN ('in', 'out')),
  kind TEXT NOT NULL CHECK (kind IN ('text', 'image')),
  body TEXT NOT NULL,       -- message text, or the caption of an image
  media_url TEXT,           -- image messages: where the SVG is served
  link_url TEXT,            -- optional page with more detail
  provider_message_id TEXT, -- inbound WhatsApp message id
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_messages_user ON messages (user_id, id);
CREATE INDEX IF NOT EXISTS idx_charts_user ON charts (user_id, id);
CREATE INDEX IF NOT EXISTS idx_readings_user ON readings (user_id, id);

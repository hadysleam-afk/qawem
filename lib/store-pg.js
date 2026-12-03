'use strict';

/** مخزن Postgres (Neon / Render / أي DATABASE_URL). */

const { Pool } = require('pg');

function codeErr(code) {
  return Object.assign(new Error(code), { code });
}

function needsSsl(connectionString) {
  if (!connectionString) return false;
  if (/sslmode=(require|verify-ca|verify-full)/.test(connectionString)) return true;
  return !/localhost|127\.0\.0\.1/.test(connectionString);
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  pass_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS plans (
  user_id TEXT PRIMARY KEY,
  state TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);
ALTER TABLE users ADD COLUMN IF NOT EXISTS verified BOOLEAN NOT NULL DEFAULT true;
CREATE TABLE IF NOT EXISTS verify_tokens (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS verify_tokens_user_idx ON verify_tokens (user_id);
CREATE TABLE IF NOT EXISTS visits (
  day DATE NOT NULL,
  vid TEXT NOT NULL,
  registered BOOLEAN NOT NULL DEFAULT false,
  PRIMARY KEY (day, vid)
);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`;

function createPgStore(connOrPool) {
  const pool =
    connOrPool && typeof connOrPool.query === 'function'
      ? connOrPool
      : new Pool({
          connectionString: connOrPool,
          ssl: needsSsl(connOrPool) ? { rejectUnauthorized: false } : undefined,
          max: 5,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 10000,
        });

  return {
    kind: 'pg',

    async init() {
      await pool.query(SCHEMA);
    },

    async createUser(user) {
      try {
        await pool.query(
          'INSERT INTO users (id, name, email, pass_hash, verified) VALUES ($1, $2, $3, $4, $5)',
          [user.id, user.name, user.email, user.passHash, user.verified !== false]
        );
      } catch (err) {
        if (err && (err.code === '23505' || /duplicate key|unique/i.test(err.message || ''))) {
          throw codeErr('email_taken');
        }
        throw err;
      }
      return user;
    },

    async findUserByEmail(email) {
      const { rows } = await pool.query(
        'SELECT id, name, email, pass_hash, created_at, verified FROM users WHERE email = $1 LIMIT 1',
        [email]
      );
      if (!rows.length) return null;
      const r = rows[0];
      return {
        id: r.id,
        name: r.name,
        email: r.email,
        passHash: r.pass_hash,
        createdAt: r.created_at,
        verified: r.verified !== false,
      };
    },

    async findUserById(id) {
      const { rows } = await pool.query(
        'SELECT id, name, email, pass_hash, created_at, verified FROM users WHERE id = $1 LIMIT 1',
        [id]
      );
      if (!rows.length) return null;
      const r = rows[0];
      return {
        id: r.id,
        name: r.name,
        email: r.email,
        passHash: r.pass_hash,
        createdAt: r.created_at,
        verified: r.verified !== false,
      };
    },

    async createSession(session) {
      await pool.query(
        'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)',
        [session.tokenHash, session.userId, session.expiresAt]
      );
    },

    async findSession(tokenHash) {
      const { rows } = await pool.query(
        'SELECT token_hash, user_id, expires_at FROM sessions WHERE token_hash = $1 LIMIT 1',
        [tokenHash]
      );
      if (!rows.length) return null;
      const r = rows[0];
      const expiresAt = new Date(r.expires_at);
      if (expiresAt.getTime() < Date.now()) {
        await pool.query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash]);
        return null;
      }
      return { tokenHash: r.token_hash, userId: r.user_id, expiresAt: expiresAt.toISOString() };
    },

    /** الجلسة + المستخدم في استعلام واحد (بدل اتنين ورا بعض). */
    async findSessionWithUser(tokenHash) {
      const { rows } = await pool.query(
        `SELECT s.token_hash, s.user_id, s.expires_at, u.id, u.name, u.email, u.pass_hash, u.created_at, u.verified
           FROM sessions s JOIN users u ON u.id = s.user_id
          WHERE s.token_hash = $1 LIMIT 1`,
        [tokenHash]
      );
      if (!rows.length) return null;
      const r = rows[0];
      const expiresAt = new Date(r.expires_at);
      if (expiresAt.getTime() < Date.now()) {
        await pool.query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash]);
        return null;
      }
      return {
        session: { tokenHash: r.token_hash, userId: r.user_id, expiresAt: expiresAt.toISOString() },
        user: { id: r.id, name: r.name, email: r.email, passHash: r.pass_hash, createdAt: r.created_at, verified: r.verified !== false },
      };
    },

    async deleteSession(tokenHash) {
      await pool.query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash]);
    },

    async deleteSessionsForUser(userId) {
      await pool.query('DELETE FROM sessions WHERE user_id = $1', [userId]);
    },

    async deleteUser(userId) {
      await pool.query('DELETE FROM sessions WHERE user_id = $1', [userId]);
      await pool.query('DELETE FROM plans WHERE user_id = $1', [userId]);
      await pool.query('DELETE FROM verify_tokens WHERE user_id = $1', [userId]);
      await pool.query('DELETE FROM users WHERE id = $1', [userId]);
    },

    async setVerified(userId) {
      await pool.query('UPDATE users SET verified = true WHERE id = $1', [userId]);
      await pool.query('DELETE FROM verify_tokens WHERE user_id = $1', [userId]);
    },

    async createVerifyToken(t) {
      await pool.query('DELETE FROM verify_tokens WHERE user_id = $1', [t.userId]);
      await pool.query(
        'INSERT INTO verify_tokens (token_hash, user_id, expires_at) VALUES ($1, $2, $3)',
        [t.tokenHash, t.userId, t.expiresAt]
      );
    },

    /** بيرجّع userId لو التوكن سليم وما انتهاش، وبيمسحه (استخدام مرة واحدة). */
    async consumeVerifyToken(tokenHash) {
      const { rows } = await pool.query(
        'DELETE FROM verify_tokens WHERE token_hash = $1 RETURNING user_id, expires_at',
        [tokenHash]
      );
      if (!rows.length) return null;
      if (new Date(rows[0].expires_at).getTime() < Date.now()) return null;
      return rows[0].user_id;
    },

    async getMeta(key) {
      const { rows } = await pool.query('SELECT value FROM meta WHERE key = $1', [key]);
      return rows.length ? rows[0].value : null;
    },

    async setMetaIfAbsent(key, value) {
      await pool.query('INSERT INTO meta (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING', [key, value]);
      const { rows } = await pool.query('SELECT value FROM meta WHERE key = $1', [key]);
      return rows[0].value;
    },

    async recordVisit(day, vid, registered) {
      await pool.query(
        `INSERT INTO visits (day, vid, registered) VALUES ($1, $2, $3)
         ON CONFLICT (day, vid) DO UPDATE SET registered = visits.registered OR EXCLUDED.registered`,
        [day, vid, registered]
      );
    },

    async visitStats(days) {
      const { rows } = await pool.query(
        `SELECT day::text AS day,
                count(*)::int AS visitors,
                sum(CASE WHEN registered THEN 1 ELSE 0 END)::int AS registered
           FROM visits WHERE day >= (current_date - $1::int)
          GROUP BY day ORDER BY day DESC`,
        [days]
      );
      return rows;
    },

    async getPlan(userId) {
      const { rows } = await pool.query('SELECT state FROM plans WHERE user_id = $1 LIMIT 1', [userId]);
      if (!rows.length) return null;
      try {
        return JSON.parse(rows[0].state);
      } catch (_) {
        return null;
      }
    },

    async savePlan(userId, state) {
      const json = JSON.stringify(state);
      await pool.query(
        `INSERT INTO plans (user_id, state) VALUES ($1, $2)
         ON CONFLICT (user_id) DO UPDATE SET state = EXCLUDED.state, updated_at = now()`,
        [userId, json]
      );
    },

    async close() {
      await pool.end();
    },
  };
}

module.exports = { createPgStore };

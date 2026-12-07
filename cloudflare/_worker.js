/*
 * قاوم — نسخة Cloudflare Pages
 * نفس منطق السيرفر الأصلي (server.js) بالحرف: حسابات، جلسات، حفظ خطة كل مستخدم،
 * تفعيل الإيميل، إحصاء الزوار، ورؤوس الأمان. الفرق إن المخزن بقى Neon Postgres
 * عبر واجهة SQL على HTTPS (بدون TCP)، وده اللي بيشتغل على Workers.
 */

import crypto from 'node:crypto';
import emailModule from './email.js'; // نفس ملف القواعد اللي الواجهة بتستخدمه (UMD: CommonJS أو global)

const emailApi = emailModule && typeof emailModule.isValidEmail === 'function' ? emailModule : globalThis.QawemEmail || {};
const isValidEmail = emailApi.isValidEmail;
const normalizeEmail = emailApi.normalizeEmail;
const EMAIL_MESSAGE_AR = emailApi.MESSAGE_AR;

const SESSION_COOKIE = 'qawem_sid';
const SESSION_DAYS = 30;
const MAX_JSON = 32 * 1024;
const MAX_STATE = 512 * 1024;

/* ------------------------------- أدوات ------------------------------- */

function codeErr(code) {
  return Object.assign(new Error(code), { code });
}

function parseCookies(header = '') {
  const out = {};
  header.split(';').forEach((part) => {
    const i = part.indexOf('=');
    if (i > 0) {
      const key = part.slice(0, i).trim();
      const value = part.slice(i + 1).trim();
      try {
        out[key] = decodeURIComponent(value);
      } catch (_) {
        out[key] = value;
      }
    }
  });
  return out;
}

const clientIp = (request) => request.headers.get('cf-connecting-ip') || 'unknown';

/* --------------------------- رؤوس الأمان --------------------------- */

const CSP = [
  "default-src 'self'",
  "base-uri 'none'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "script-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
].join('; ');

function applySecurityHeaders(headers) {
  headers.set('Content-Security-Policy', CSP);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set('Permissions-Policy', 'geolocation=(), microphone=(), camera=(), payment=()');
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  headers.set('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
}

/* ----------------------------- الحماية ----------------------------- */

const buckets = new Map();

function rateLimit(key, max, windowMs) {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || now > bucket.reset) {
    bucket = { count: 0, reset: now + windowMs };
    if (buckets.size > 5000) {
      for (const [k, b] of buckets) if (now > b.reset) buckets.delete(k);
    }
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  return bucket.count <= max;
}

/* عدّادات عالمية في قاعدة البيانات: نفس المفتاح بيتحسب من كل مكان في العالم،
   مش لكل موقع على حدة. المفاتيح متخزنة مشفّرة (بملح) فمفيش IP خام في الداتابيز. */
let rateSalt = null;

async function rateKey(store, raw) {
  if (!rateSalt) {
    rateSalt = await store.getMeta('rate_salt');
    if (!rateSalt) rateSalt = await store.setMetaIfAbsent('rate_salt', crypto.randomBytes(24).toString('hex'));
  }
  return 'r_' + sha256(`${rateSalt}|${raw}`).slice(0, 40);
}

async function dbLimit(store, rawKey, max, windowMs) {
  try {
    const key = await rateKey(store, rawKey);
    const { rows } = await store.query(
      `INSERT INTO rate_limits (key, count, reset_at)
       VALUES ($1, 1, now() + ($2::int * interval '1 millisecond'))
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN rate_limits.reset_at <= now() THEN 1 ELSE rate_limits.count + 1 END,
         reset_at = CASE WHEN rate_limits.reset_at <= now()
                         THEN now() + ($2::int * interval '1 millisecond')
                         ELSE rate_limits.reset_at END
       RETURNING count`,
      [key, windowMs]
    );
    if (Math.random() < 0.05) {
      store.query('DELETE FROM rate_limits WHERE reset_at < now()', []).catch(() => {});
    }
    return Number(rows[0] && rows[0].count) <= max;
  } catch (err) {
    console.error('[qawem] rate-limit store error:', err && err.message);
    return true; // العدّاد المحلي في نفس الـ isolate لسه شغّال
  }
}

function sameOrigin(request) {
  const site = request.headers.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') return false;
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch (_) {
    return false;
  }
}

/* ------------------------------ كلمات السر ------------------------------ */

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt}$${hash.toString('hex')}`;
}

function verifyPassword(password, stored) {
  try {
    const parts = String(stored).split('$');
    if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
    const [, n, r, p, salt, hex] = parts;
    const expected = Buffer.from(hex, 'hex');
    const actual = crypto.scryptSync(password, salt, expected.length, { N: Number(n), r: Number(r), p: Number(p) });
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch (_) {
    return false;
  }
}

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

/* ------------------------------ المخزن (Neon) ------------------------------ */

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    pass_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS plans (
    user_id TEXT PRIMARY KEY,
    state TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id)`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS verified BOOLEAN NOT NULL DEFAULT true`,
  `CREATE TABLE IF NOT EXISTS verify_tokens (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS verify_tokens_user_idx ON verify_tokens (user_id)`,
  `CREATE TABLE IF NOT EXISTS visits (
    day DATE NOT NULL,
    vid TEXT NOT NULL,
    registered BOOLEAN NOT NULL DEFAULT false,
    PRIMARY KEY (day, vid)
  )`,
  `CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, count INT NOT NULL DEFAULT 0, reset_at TIMESTAMPTZ NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS rate_limits_reset_idx ON rate_limits (reset_at)`,
];

function normalizeResult(data) {
  let rows = data && Array.isArray(data.rows) ? data.rows : [];
  const fields = data && Array.isArray(data.fields) ? data.fields : null;
  if (rows.length && Array.isArray(rows[0]) && fields) {
    rows = rows.map((r) => {
      const o = {};
      fields.forEach((f, i) => {
        o[f.name] = r[i];
      });
      return o;
    });
  }
  const rowCount = data && typeof data.rowCount === 'number' ? data.rowCount : rows.length;
  return { rows, rowCount };
}

function createStore(env) {
  const conn = env.DATABASE_URL;
  if (!conn) throw new Error('DATABASE_URL missing');
  const host = new URL(conn).hostname;
  const endpoint = `https://${host}/sql`;

  // قاطع دائرة: لو الداتابيز وقعت، الـ API يرد 503 فورًا بدل ما يستنى.
  let breakerUntil = 0;
  let failures = 0;

  async function query(text, params = []) {
    if (Date.now() < breakerUntil) throw codeErr('unavailable');
    let res;
    try {
      res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Neon-Connection-String': conn,
          'Neon-Pool-Opt-In': 'true',
        },
        body: JSON.stringify({ query: text, params }),
        signal: AbortSignal.timeout(5000),
      });
    } catch (_) {
      failures += 1;
      if (failures >= 3) {
        breakerUntil = Date.now() + 20000;
        failures = 0;
      }
      throw codeErr('unavailable');
    }
    if (res.status >= 500) {
      failures += 1;
      if (failures >= 3) {
        breakerUntil = Date.now() + 20000;
        failures = 0;
      }
      throw codeErr('unavailable');
    }
    if (!res.ok) {
      const text = (await res.text()).slice(0, 500);
      let pgCode = '';
      let pgMsg = text;
      try {
        const parsed = JSON.parse(text);
        pgCode = String(parsed.code || '');
        pgMsg = String(parsed.message || text);
      } catch (_) {}
      if (pgCode === '23505') {
        // إيميل مكرر: خطأ متوقع في التسجيل، مش عطل في الداتابيز
        const dup = codeErr('23505');
        dup.message = pgMsg;
        throw dup;
      }
      console.error('[qawem] db error:', res.status, pgCode, pgMsg);
      failures += 1;
      if (failures >= 3) {
        breakerUntil = Date.now() + 20000;
        failures = 0;
      }
      throw codeErr('unavailable');
    }
    failures = 0;
    return normalizeResult(await res.json());
  }

  return {
    kind: 'pg',
    query,

    async init() {
      for (const statement of SCHEMA) await query(statement);
    },

    async createUser(user) {
      try {
        await query('INSERT INTO users (id, name, email, pass_hash, verified) VALUES ($1, $2, $3, $4, $5)', [
          user.id, user.name, user.email, user.passHash, user.verified !== false,
        ]);
      } catch (err) {
        if (err && (err.code === '23505' || /duplicate key|unique/i.test(err.message || ''))) {
          throw codeErr('email_taken');
        }
        throw err;
      }
      return user;
    },

    async findUserByEmail(email) {
      const { rows } = await query(
        'SELECT id, name, email, pass_hash, created_at, verified FROM users WHERE email = $1 LIMIT 1',
        [email]
      );
      return rows.length ? mapUser(rows[0]) : null;
    },

    async findUserById(id) {
      const { rows } = await query(
        'SELECT id, name, email, pass_hash, created_at, verified FROM users WHERE id = $1 LIMIT 1',
        [id]
      );
      return rows.length ? mapUser(rows[0]) : null;
    },

    async createSession(session) {
      await query('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [
        session.tokenHash, session.userId, session.expiresAt,
      ]);
    },

    async findSession(tokenHash) {
      const { rows } = await query('SELECT token_hash, user_id, expires_at FROM sessions WHERE token_hash = $1 LIMIT 1', [tokenHash]);
      if (!rows.length) return null;
      const r = rows[0];
      const expiresAt = new Date(r.expires_at);
      if (expiresAt.getTime() < Date.now()) {
        await query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash]);
        return null;
      }
      return { tokenHash: r.token_hash, userId: r.user_id, expiresAt: expiresAt.toISOString() };
    },

    async findSessionWithUser(tokenHash) {
      const { rows } = await query(
        `SELECT s.token_hash, s.user_id, s.expires_at, u.id, u.name, u.email, u.pass_hash, u.created_at, u.verified
           FROM sessions s JOIN users u ON u.id = s.user_id
          WHERE s.token_hash = $1 LIMIT 1`,
        [tokenHash]
      );
      if (!rows.length) return null;
      const r = rows[0];
      const expiresAt = new Date(r.expires_at);
      if (expiresAt.getTime() < Date.now()) {
        await query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash]);
        return null;
      }
      return {
        session: { tokenHash: r.token_hash, userId: r.user_id, expiresAt: expiresAt.toISOString() },
        user: mapUser(r),
      };
    },

    async deleteSession(tokenHash) {
      await query('DELETE FROM sessions WHERE token_hash = $1', [tokenHash]);
    },

    async deleteUser(userId) {
      await query('DELETE FROM sessions WHERE user_id = $1', [userId]);
      await query('DELETE FROM plans WHERE user_id = $1', [userId]);
      await query('DELETE FROM verify_tokens WHERE user_id = $1', [userId]);
      await query('DELETE FROM users WHERE id = $1', [userId]);
    },

    async setVerified(userId) {
      await query('UPDATE users SET verified = true WHERE id = $1', [userId]);
      await query('DELETE FROM verify_tokens WHERE user_id = $1', [userId]);
    },

    async createVerifyToken(t) {
      await query('DELETE FROM verify_tokens WHERE user_id = $1', [t.userId]);
      await query('INSERT INTO verify_tokens (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [
        t.tokenHash, t.userId, t.expiresAt,
      ]);
    },

    async consumeVerifyToken(tokenHash) {
      const { rows } = await query('DELETE FROM verify_tokens WHERE token_hash = $1 RETURNING user_id, expires_at', [tokenHash]);
      if (!rows.length) return null;
      if (new Date(rows[0].expires_at).getTime() < Date.now()) return null;
      return rows[0].user_id;
    },

    async getMeta(key) {
      const { rows } = await query('SELECT value FROM meta WHERE key = $1', [key]);
      return rows.length ? rows[0].value : null;
    },

    async setMetaIfAbsent(key, value) {
      await query('INSERT INTO meta (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING', [key, value]);
      const { rows } = await query('SELECT value FROM meta WHERE key = $1', [key]);
      return rows[0].value;
    },

    async recordVisit(day, vid, registered) {
      await query(
        `INSERT INTO visits (day, vid, registered) VALUES ($1, $2, $3)
         ON CONFLICT (day, vid) DO UPDATE SET registered = visits.registered OR EXCLUDED.registered`,
        [day, vid, registered]
      );
    },

    async visitStats(days) {
      const { rows } = await query(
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
      const { rows } = await query('SELECT state FROM plans WHERE user_id = $1 LIMIT 1', [userId]);
      if (!rows.length) return null;
      try {
        return JSON.parse(rows[0].state);
      } catch (_) {
        return null;
      }
    },

    async savePlan(userId, state) {
      const json = JSON.stringify(state);
      await query(
        `INSERT INTO plans (user_id, state) VALUES ($1, $2)
         ON CONFLICT (user_id) DO UPDATE SET state = EXCLUDED.state, updated_at = now()`,
        [userId, json]
      );
    },
  };
}

function mapUser(r) {
  const raw = r.verified;
  const verified = raw === true || raw === 't' || raw === 'true' || raw === 1 || raw === '1';
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    passHash: r.pass_hash,
    createdAt: r.created_at,
    verified,
  };
}

let storePromise = null;
function getStore(env) {
  if (!storePromise) storePromise = Promise.resolve(createStore(env));
  return storePromise;
}

/* ------------------------------ الجلسات ------------------------------ */

function setSessionCookie(headers, token, maxAgeSeconds) {
  headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}; Secure`
  );
}

async function startSession(store, headers, user) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400 * 1000).toISOString();
  await store.createSession({ tokenHash: sha256(token), userId: user.id, expiresAt });
  // سقف 20 جلسة للحساب الواحد + تنظيف المنتهية: تسجيل دخول متكرر مايكبرش الجدول
  store
    .query(
      `DELETE FROM sessions WHERE user_id = $1 AND (expires_at < now() OR token_hash IN (
         SELECT token_hash FROM sessions WHERE user_id = $1 ORDER BY expires_at DESC OFFSET 20))`,
      [user.id]
    )
    .catch(() => {});
  setSessionCookie(headers, token, SESSION_DAYS * 86400);
}

async function currentSession(request, store) {
  const token = parseCookies(request.headers.get('cookie') || '')[SESSION_COOKIE];
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const tokenHash = sha256(token);
  const found = await store.findSessionWithUser(tokenHash);
  if (!found) return null;
  return { user: found.user, tokenHash };
}

/* ------------------------------ الردود ------------------------------ */

function sendJson(status, body, extra) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    Vary: 'Accept-Encoding',
  });
  applySecurityHeaders(headers);
  if (extra) {
    if (typeof extra.forEach === 'function') extra.forEach((v, k) => headers.append(k, v));
    else for (const [k, v] of Object.entries(extra)) headers.set(k, v);
  }
  return new Response(JSON.stringify(body), { status, headers });
}

const decoder = new TextDecoder();

/** بيقرأ الجسم من الستريم ويقف عند الحد بالبايت: الطلب الكبير مايتخزنش في الذاكرة أصلًا. */
async function readBodyText(request, limit) {
  const stream = request.body;
  if (!stream) return '';
  const reader = stream.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        try {
          await reader.cancel(); // الباقي مايتقراش خالص
        } catch (_) {}
        throw codeErr('too_large');
      }
      chunks.push(value);
    }
  } finally {
    try {
      reader.releaseLock();
    } catch (_) {}
  }
  if (!size) return '';
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return decoder.decode(bytes);
}

async function readJson(request, limit) {
  const type = String(request.headers.get('content-type') || '');
  if (!type.includes('application/json')) throw codeErr('bad_content_type');
  // الحجم المعلن فحص سريع، والحد الحقيقي على البايتات اللي بتتقرأ فعلًا من الستريم.
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > limit) throw codeErr('too_large');
  const raw = await readBodyText(request, limit);
  if (raw.length > limit) throw codeErr('too_large');
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('bad');
    return parsed;
  } catch (_) {
    throw codeErr('bad_json');
  }
}

const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email, verified: user.verified !== false });

/* ------------------------------ التحقق ------------------------------ */

const cleanEmail = (value) => normalizeEmail(value);

function cleanName(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, 60) : '';
}

const COMMON_PASSWORDS = new Set([
  '12345678', '123456789', '1234567890', 'password', 'password1', 'qwertyui', 'qwerty123',
  '11111111', '00000000', 'iloveyou', 'abc12345', 'admin123', 'letmein1', '87654321',
]);

function checkPassword(value, email = '') {
  if (typeof value !== 'string') return false;
  if (value.length < 8 || value.length > 200) return false;
  const lower = value.toLowerCase();
  if (COMMON_PASSWORDS.has(lower)) return false;
  if (email && (lower === email || lower === email.split('@')[0])) return false;
  if (/^(.)\1+$/.test(value)) return false;
  return true;
}

/* ------------------------------ المسارات ------------------------------ */

async function handleSignup(request, store, env) {
  const cookies = new Headers();
  const ip = clientIp(request);
  // 40/ساعة لكل IP: الفصل كله ممكن يبقى على شبكة واحدة، فالسقف لازم يستوعب دفعة تسجيل حقيقية.
  if (
    !rateLimit(`signup:${ip}`, 40, 60 * 60 * 1000) ||
    !(await dbLimit(store, `signup:ip:${ip}`, 40, 60 * 60 * 1000)) ||
    !(await dbLimit(store, 'signup:global', 400, 60 * 60 * 1000))
  ) {
    return sendJson(429, { error: 'too_many_requests' });
  }
  const body = await readJson(request, MAX_JSON);
  const name = cleanName(body.name) || cleanEmail(body.email).split('@')[0] || 'صاحب الخطة';
  const email = cleanEmail(body.email);
  const password = body.password;

  if (!isValidEmail(email)) return sendJson(400, { error: 'invalid_email', message: EMAIL_MESSAGE_AR });
  if (!checkPassword(password, email)) return sendJson(400, { error: 'weak_password' });

  const existing = await store.findUserByEmail(email);
  if (existing && existing.verified === false) await store.deleteUser(existing.id);
  else if (existing) return sendJson(409, { error: 'email_taken' });

  const user = {
    id: `u_${crypto.randomBytes(9).toString('hex')}`,
    name,
    email,
    passHash: hashPassword(password),
    createdAt: new Date().toISOString(),
    verified: !verificationEnabled(env),
  };

  try {
    await store.createUser(user);
  } catch (err) {
    if (err.code === 'email_taken') return sendJson(409, { error: 'email_taken' });
    throw err;
  }

  await startSession(store, cookies, user);
  if (!user.verified) sendVerification(store, user, env);
  return sendJson(201, { user: publicUser(user) }, cookies);
}

async function handleLogin(request, store) {
  const cookies = new Headers();
  const ip = clientIp(request);
  // سقف الحجم لكل IP بيتفحص قبل أي تحقق، فمفيش محاولات غير محدودة تستهلك المعالج.
  if (
    !rateLimit(`login-ip:${ip}`, 60, 15 * 60 * 1000) ||
    !(await dbLimit(store, `login:ip:${ip}`, 60, 15 * 60 * 1000))
  ) {
    return sendJson(429, { error: 'too_many_requests' });
  }
  const body = await readJson(request, MAX_JSON);
  const email = cleanEmail(body.email);
  const password = body.password;

  if (!email || typeof password !== 'string' || !password) {
    return sendJson(400, { error: 'invalid_credentials' });
  }

  const user = await store.findUserByEmail(email);
  const ok = user ? verifyPassword(password, user.passHash) : verifyPassword(password, 'scrypt$16384$8$1$00$00');

  /* العدّادات بتتحسب على المحاولات الغلط بس، والكلمة الصح بتعدّي قبلها.
     قبل كده كل محاولة كانت بتتحسب، فأي حد يقدر يقفل دخول أي حساب (حتى حساب هادي)
     بثمانية تخمينات غلط كل ربع ساعة. كده القفل على التخمين نفسه، مش على صاحب الحساب. */
  if (!ok || !user) {
    const allowed =
      rateLimit(`login-fail:${ip}:${email}`, 8, 15 * 60 * 1000) &&
      (await dbLimit(store, `login-fail:em:${email}`, 20, 15 * 60 * 1000)) &&
      (await dbLimit(store, 'login-fail:global', 4000, 60 * 60 * 1000));
    if (!allowed) return sendJson(429, { error: 'too_many_requests' });
    return sendJson(401, { error: 'invalid_credentials' });
  }

  // دخول ناجح: نمسح عدّاد فشل الإيميل ده (أفضل جهد، مش شرط للدخول)
  try {
    await store.query('DELETE FROM rate_limits WHERE key = $1', [await rateKey(store, `login-fail:em:${email}`)]);
  } catch (_) {}

  await startSession(store, cookies, user);
  return sendJson(200, { user: publicUser(user) }, cookies);
}

async function handleLogout(request, store) {
  const cookies = new Headers();
  const session = await currentSession(request, store);
  if (session) await store.deleteSession(session.tokenHash);
  setSessionCookie(cookies, '', 0);
  return sendJson(200, { ok: true }, cookies);
}

async function handleDeleteAccount(request, store) {
  const cookies = new Headers();
  const session = await currentSession(request, store);
  if (!session) return sendJson(401, { error: 'unauthorized' });
  if (!rateLimit(`delete:${session.user.id}`, 5, 15 * 60 * 1000)) {
    return sendJson(429, { error: 'too_many_requests' });
  }
  const body = await readJson(request, MAX_JSON);
  if (typeof body.password !== 'string' || !verifyPassword(body.password, session.user.passHash)) {
    return sendJson(403, { error: 'wrong_password' });
  }
  await store.deleteUser(session.user.id);
  try {
    await store.query('DELETE FROM rate_limits WHERE key = $1', [await rateKey(store, `login:em:${session.user.email}`)]);
  } catch (_) {}
  setSessionCookie(cookies, '', 0);
  return sendJson(200, { ok: true }, cookies);
}

async function handleMe(request, store) {
  const session = await currentSession(request, store);
  if (!session) return sendJson(200, { user: null });
  return sendJson(200, { user: publicUser(session.user) });
}

async function handleState(request, store) {
  const session = await currentSession(request, store);
  if (!session) return sendJson(401, { error: 'unauthorized' });
  if (session.user.verified === false) return sendJson(403, { error: 'email_unverified' });

  if (request.method === 'GET') {
    const state = await store.getPlan(session.user.id);
    return sendJson(200, { state: state || null });
  }

  if (!rateLimit(`save:${session.user.id}`, 120, 5 * 60 * 1000)) {
    return sendJson(429, { error: 'too_many_requests' });
  }

  const body = await readJson(request, MAX_STATE);
  const state = body.state;
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    return sendJson(400, { error: 'bad_state' });
  }
  await store.savePlan(session.user.id, state);
  return sendJson(200, { ok: true, savedAt: new Date().toISOString() });
}

/* ------------------------------ التفعيل ------------------------------ */

const VERIFY_HOURS = 24;

function baseUrl(env) {
  return (env.PUBLIC_URL || '').replace(/\/+$/, '');
}

function verificationEnabled(env) {
  const base = baseUrl(env);
  if (!env.BREVO_API_KEY || !env.MAIL_FROM || !base) return false;
  return /^https:\/\//.test(base);
}

async function sendMail(env, { to, subject, html, text }) {
  try {
    const res = await fetch(env.BREVO_ENDPOINT || 'https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: env.MAIL_FROM_NAME || 'قاوم', email: env.MAIL_FROM },
        to: [{ email: to }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
      signal: AbortSignal.timeout(5000),
    });
    return { ok: res.ok };
  } catch (_) {
    return { ok: false };
  }
}

const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function sendVerification(store, user, env) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + VERIFY_HOURS * 3600 * 1000).toISOString();
  const link = `${baseUrl(env)}/verify?token=${token}`;
  const hello = user.name ? `أهلاً ${user.name}،` : 'أهلاً،';
  const text = `${hello}\nدوس على اللينك ده عشان تفعّل حسابك في قاوم (صالح 24 ساعة):\n${link}\n\nلو مسجلتش إنت، تجاهل الرسالة.`;
  const html = `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;line-height:1.8"><p>${esc(hello)}</p><p>دوس على الزرار عشان تفعّل حسابك في قاوم (صالح 24 ساعة):</p><p><a href="${esc(link)}" style="background:#1f6b57;color:#fff;padding:10px 22px;border-radius:8px;text-decoration:none">فعّل حسابي</a></p><p style="color:#666;font-size:13px">لو مسجلتش إنت، تجاهل الرسالة.</p></div>`;
  store
    .createVerifyToken({ tokenHash: sha256(token), userId: user.id, expiresAt })
    .then(() => sendMail(env, { to: user.email, subject: 'فعّل حسابك في قاوم', html, text }))
    .catch(() => {});
}

function verifyPage(ok) {
  const title = ok ? 'اتفعّل حسابك ✓' : 'اللينك ده مش شغّال';
  const msg = ok
    ? 'تمام، حسابك اتفعّل. تقدر تكمل على قاوم.'
    : 'اللينك منتهي أو اتستخدم قبل كده. ادخل على قاوم واطلب لينك جديد من زرار «ابعت تاني».';
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} | قاوم</title><style>body{margin:0;font-family:Tahoma,"Segoe UI",system-ui,sans-serif;background:#f6f4ef;color:#1d2a26;display:grid;place-items:center;min-height:100vh;text-align:center;padding:20px}main{max-width:420px}a{display:inline-block;margin-top:14px;background:#1f6b57;color:#fff;padding:10px 24px;border-radius:8px;text-decoration:none}@media(prefers-color-scheme:dark){body{background:#101614;color:#e8efec}}</style></head><body><main><h1>${title}</h1><p>${msg}</p><a href="/">افتح قاوم</a></main></body></html>`;
}

async function handleVerify(request, store) {
  if (!rateLimit(`verify:${clientIp(request)}`, 30, 15 * 60 * 1000)) {
    return sendJson(429, { error: 'too_many_requests' });
  }
  const token = new URL(request.url).searchParams.get('token') || '';
  let ok = false;
  if (/^[a-f0-9]{64}$/.test(token)) {
    const userId = await store.consumeVerifyToken(sha256(token));
    if (userId) {
      await store.setVerified(userId);
      ok = true;
    }
  }
  const headers = new Headers({ 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  applySecurityHeaders(headers);
  return new Response(verifyPage(ok), { status: ok ? 200 : 400, headers });
}

async function handleResend(request, store, env) {
  const session = await currentSession(request, store);
  if (!session) return sendJson(401, { error: 'unauthorized' });
  if (session.user.verified !== false) return sendJson(200, { ok: true, verified: true });
  if (
    !rateLimit(`resend:${session.user.id}`, 3, 60 * 60 * 1000) ||
    !rateLimit(`resend-ip:${clientIp(request)}`, 10, 60 * 60 * 1000)
  ) {
    return sendJson(429, { error: 'too_many_requests' });
  }
  sendVerification(store, session.user, env);
  return sendJson(200, { ok: true });
}

/* ------------------------------ الزوار ------------------------------ */

let visitSalt = null;

async function handleHit(request, store) {
  if (!rateLimit(`hit:${clientIp(request)}`, 60, 60 * 60 * 1000)) {
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  }
  if (!(await dbLimit(store, 'hit:global', 30000, 60 * 60 * 1000))) {
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  }
  if (!visitSalt) visitSalt = await store.setMetaIfAbsent('visit_salt', crypto.randomBytes(24).toString('hex'));
  const day = new Date().toISOString().slice(0, 10);
  const vid = sha256(`${visitSalt}|${day}|${clientIp(request)}|${request.headers.get('user-agent') || ''}`).slice(0, 24);
  const session = await currentSession(request, store).catch(() => null);
  await store.recordVisit(day, vid, Boolean(session));
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}

/* ------------------------------ الملفات ------------------------------ */

const NO_STORE = (pathname) =>
  pathname === '/' || pathname === '/index.html' || pathname === '/sw.js' || pathname === '/manifest.webmanifest';

async function serveStatic(request, env, pathname) {
  if (/\/\.(?!well-known\/)/.test(pathname)) {
    return new Response('مش موجود', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  const assetRequest = new Request(request.url, { method: request.method === 'HEAD' ? 'GET' : request.method, headers: request.headers });
  const res = await env.ASSETS.fetch(assetRequest);
  // Pages بترجّع صفحة البداية لأي مسار مش موجود (soft 404)؛ بنحوّلها 404 حقيقي
  // عشان ملفات زي /package.json أو /README.md ماتبانش موجودة.
  const isHtml = String(res.headers.get('content-type') || '').includes('text/html');
  const isRealHtml = pathname === '/' || pathname === '/index.html' || pathname === '/privacy.html';
  if (res.status === 404 || (isHtml && !isRealHtml)) {
    const notFound = new Headers({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    applySecurityHeaders(notFound);
    return new Response(request.method === 'HEAD' ? null : 'مش موجود', { status: 404, headers: notFound });
  }
  const headers = new Headers(res.headers);
  applySecurityHeaders(headers);
  headers.set(
    'Cache-Control',
    NO_STORE(pathname)
      ? 'no-store'
      : /^\/(fonts|icons|sounds)\//.test(pathname)
        ? 'public, max-age=2592000'
        : 'public, max-age=3600'
  );
  return new Response(request.method === 'HEAD' ? null : res.body, { status: res.status, headers });
}

/* ------------------------------ الراوتر ------------------------------ */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch (_) {
      return sendJson(400, { error: 'bad_url' });
    }

    const mutating = request.method !== 'GET' && request.method !== 'HEAD';
    if (mutating && !sameOrigin(request)) {
      return sendJson(403, { error: 'bad_origin' });
    }

    if (pathname.startsWith('/api/') && !rateLimit(`api:${clientIp(request)}`, 600, 5 * 60 * 1000)) {
      return sendJson(429, { error: 'too_many_requests' }, { 'Retry-After': '300' });
    }

    const isApi = pathname.startsWith('/api/') || pathname === '/verify';
    if (!isApi) {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return sendJson(405, { error: 'method_not_allowed' });
      }
      return serveStatic(request, env, pathname);
    }

    try {
      const store = await getStore(env);

      if (pathname === '/api/health') {
        return sendJson(200, { ok: true, store: store.kind, runtime: 'cf-pages' });
      }

      if (pathname === '/api/auth/signup' && request.method === 'POST') return await handleSignup(request, store, env);
      if (pathname === '/api/auth/login' && request.method === 'POST') return await handleLogin(request, store);
      if (pathname === '/api/auth/logout' && request.method === 'POST') return await handleLogout(request, store);
      if (pathname === '/api/auth/resend' && request.method === 'POST') return await handleResend(request, store, env);
      if (pathname === '/api/hit' && request.method === 'POST') return await handleHit(request, store);
      if (pathname === '/api/auth/me' && request.method === 'GET') return await handleMe(request, store);
      if (pathname === '/api/account/delete' && request.method === 'POST') return await handleDeleteAccount(request, store);

      if (pathname === '/api/state') {
        if (request.method === 'GET' || request.method === 'PUT') return await handleState(request, store);
        return new Response(null, { status: 405, headers: { Allow: 'GET, PUT' } });
      }

      if (pathname === '/verify' && (request.method === 'GET' || request.method === 'HEAD')) {
        return await handleVerify(request, store);
      }

      if (pathname.startsWith('/api/')) return sendJson(404, { error: 'not_found' });

      return serveStatic(request, env, pathname);
    } catch (err) {
      if (err.code === 'unavailable') return sendJson(503, { error: 'server_error' }, { 'Retry-After': '20' });
      if (err.code === 'too_large') return sendJson(413, { error: 'too_large' });
      if (err.code === 'bad_json') return sendJson(400, { error: 'bad_json' });
      if (err.code === 'bad_content_type') return sendJson(415, { error: 'bad_content_type' });
      console.error('[qawem]', err && err.message ? err.message : err);
      return sendJson(500, { error: 'server_error' });
    }
  },
};

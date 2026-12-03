'use strict';

/**
 * قاوم — مخطط الأسبوع
 * سيرفر Node بدون أي فريمورك: حساب ودخول، جلسات، حفظ خطة كل مستخدم، وخدمة الواجهة.
 * التشغيل: node server.js   (PORT و DATABASE_URL اختياريين)
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const { createStore } = require('./lib/store');
const mailer = require('./lib/mailer');

const PORT = Number(process.env.PORT || 4173);
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, 'public');
const IS_PROD = process.env.NODE_ENV === 'production';

const SESSION_COOKIE = 'qawem_sid';
const SESSION_DAYS = 30;
const MAX_JSON = 32 * 1024; // 32KB لطلبات الحساب
const MAX_STATE = 512 * 1024; // 512KB لحفظ الخطة

const store = createStore();

/* ------------------------------- أدوات ------------------------------- */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.txt': 'text/plain; charset=utf-8',
};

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

function isHttps(req) {
  if (req.socket && req.socket.encrypted) return true;
  const proto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  return proto === 'https';
}

const TRUST_PROXY = process.env.TRUST_PROXY === '1' || IS_PROD;

function clientIp(req) {
  if (TRUST_PROXY) {
    // آخر عنوان هو اللي ضافه البروكسي الموثوق؛ الأول ممكن المهاجم يزوّره.
    const parts = String(req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean);
    if (parts.length) return parts[parts.length - 1];
  }
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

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

function applySecurityHeaders(req, res) {
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=(), payment=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  if (isHttps(req)) {
    res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  }
}

/* ----------------------------- الحماية ----------------------------- */

const buckets = new Map();

function rateLimit(key, max, windowMs) {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || now > bucket.reset) {
    bucket = { count: 0, reset: now + windowMs };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  return bucket.count <= max;
}

setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (now > bucket.reset) buckets.delete(key);
  }
}, 60 * 1000).unref();

function sameOrigin(req) {
  const origin = req.headers.origin;
  const site = req.headers['sec-fetch-site'];
  if (site && site !== 'same-origin' && site !== 'none') return false;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch (_) {
    return false;
  }
}

/* ------------------------------ كلمات السر ------------------------------ */

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, SCRYPT.keylen, {
    N: SCRYPT.N,
    r: SCRYPT.r,
    p: SCRYPT.p,
  });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt}$${hash.toString('hex')}`;
}

function verifyPassword(password, stored) {
  try {
    const parts = String(stored).split('$');
    if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
    const [, n, r, p, salt, hex] = parts;
    const expected = Buffer.from(hex, 'hex');
    const actual = crypto.scryptSync(password, salt, expected.length, {
      N: Number(n),
      r: Number(r),
      p: Number(p),
    });
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch (_) {
    return false;
  }
}

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

/* ------------------------------ الجلسات ------------------------------ */

function setSessionCookie(req, res, token, maxAgeSeconds) {
  const parts = [
    `${SESSION_COOKIE}=${token}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

async function startSession(req, res, user) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400 * 1000).toISOString();
  await store.createSession({ tokenHash: sha256(token), userId: user.id, expiresAt });
  setSessionCookie(req, res, token, SESSION_DAYS * 86400);
}

async function currentSession(req) {
  const token = parseCookies(req.headers.cookie || '')[SESSION_COOKIE];
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const tokenHash = sha256(token);
  const found = await store.findSessionWithUser(tokenHash);
  if (!found) return null;
  return { user: found.user, tokenHash };
}

/* ------------------------------ الردود ------------------------------ */

const COMPRESSIBLE = /^(text\/|application\/(json|javascript|manifest\+json)|image\/svg)/;

function acceptsGzip(req) {
  return /\bgzip\b/.test(req.headers['accept-encoding'] || '');
}

function sendJson(res, status, body) {
  const payload = Buffer.from(JSON.stringify(body));
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    Vary: 'Accept-Encoding',
  };
  const req = res.req;
  if (payload.length > 1024 && req && acceptsGzip(req)) {
    const gz = zlib.gzipSync(payload, { level: 6 });
    headers['Content-Encoding'] = 'gzip';
    headers['Content-Length'] = gz.length;
    res.writeHead(status, headers);
    return res.end(gz);
  }
  headers['Content-Length'] = payload.length;
  res.writeHead(status, headers);
  res.end(payload);
}

/* ملفات ثابتة مضغوطة ومخزنة في الذاكرة (بتتحدث لو الملف اتغير) */
const staticCache = new Map();

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(codeErr('too_large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function readJson(req, limit) {
  const type = String(req.headers['content-type'] || '');
  if (!type.includes('application/json')) throw codeErr('bad_content_type');
  const raw = await readBody(req, limit);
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

const { isValidEmail, normalizeEmail, MESSAGE_AR: EMAIL_MESSAGE_AR } = require('./public/email');

function cleanEmail(value) {
  return normalizeEmail(value);
}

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

async function handleSignup(req, res) {
  if (!rateLimit(`signup:${clientIp(req)}`, 8, 60 * 60 * 1000)) {
    return sendJson(res, 429, { error: 'too_many_requests' });
  }
  const body = await readJson(req, MAX_JSON);
  const name = cleanName(body.name) || cleanEmail(body.email).split('@')[0] || 'صاحب الخطة';
  const email = cleanEmail(body.email);
  const password = body.password;

  if (!isValidEmail(email)) return sendJson(res, 400, { error: 'invalid_email', message: EMAIL_MESSAGE_AR });
  if (!checkPassword(password, email)) return sendJson(res, 400, { error: 'weak_password' });

  const existing = await store.findUserByEmail(email);
  // حساب لسه متفعّلش ممكن حد يكون سجّل بيه إيميل مش بتاعه: التسجيل التاني بيحل محله (وبيتطلب تفعيل برضه).
  if (existing && existing.verified === false) await store.deleteUser(existing.id);
  else if (existing) return sendJson(res, 409, { error: 'email_taken' });

  const user = {
    id: `u_${crypto.randomBytes(9).toString('hex')}`,
    name,
    email,
    passHash: hashPassword(password),
    createdAt: new Date().toISOString(),
    verified: !verificationEnabled(),
  };

  try {
    await store.createUser(user);
  } catch (err) {
    if (err.code === 'email_taken') return sendJson(res, 409, { error: 'email_taken' });
    throw err;
  }

  await startSession(req, res, user);
  if (!user.verified) sendVerification(req, user); // في الخلفية: مبنستناش الإرسال
  return sendJson(res, 201, { user: publicUser(user) });
}

async function handleLogin(req, res) {
  const ip = clientIp(req);
  if (!rateLimit(`login-ip:${ip}`, 30, 15 * 60 * 1000)) {
    return sendJson(res, 429, { error: 'too_many_requests' });
  }
  const body = await readJson(req, MAX_JSON);
  const email = cleanEmail(body.email);
  const password = body.password;

  // من غير شرط صيغة هنا عمدًا: حسابات قديمة لازم تفضل تقدر تدخل مهما كان شكل إيميلها.
  if (!email || typeof password !== 'string' || !password) {
    return sendJson(res, 400, { error: 'invalid_credentials' });
  }
  if (!rateLimit(`login:${ip}:${email}`, 8, 15 * 60 * 1000)) {
    return sendJson(res, 429, { error: 'too_many_requests' });
  }

  const user = await store.findUserByEmail(email);
  const ok = user ? verifyPassword(password, user.passHash) : verifyPassword(password, 'scrypt$16384$8$1$00$00');
  if (!ok || !user) {
    return sendJson(res, 401, { error: 'invalid_credentials' });
  }

  await startSession(req, res, user);
  return sendJson(res, 200, { user: publicUser(user) });
}

async function handleLogout(req, res) {
  const session = await currentSession(req);
  if (session) await store.deleteSession(session.tokenHash);
  setSessionCookie(req, res, '', 0);
  return sendJson(res, 200, { ok: true });
}

async function handleDeleteAccount(req, res) {
  const session = await currentSession(req);
  if (!session) return sendJson(res, 401, { error: 'unauthorized' });
  if (!rateLimit(`delete:${session.user.id}`, 5, 15 * 60 * 1000)) {
    return sendJson(res, 429, { error: 'too_many_requests' });
  }
  const body = await readJson(req, MAX_JSON);
  if (typeof body.password !== 'string' || !verifyPassword(body.password, session.user.passHash)) {
    return sendJson(res, 403, { error: 'wrong_password' });
  }
  await store.deleteUser(session.user.id);
  setSessionCookie(req, res, '', 0);
  return sendJson(res, 200, { ok: true });
}

async function handleMe(req, res) {
  const session = await currentSession(req);
  if (!session) return sendJson(res, 200, { user: null });
  return sendJson(res, 200, { user: publicUser(session.user) });
}

async function handleState(req, res) {
  const session = await currentSession(req);
  if (!session) return sendJson(res, 401, { error: 'unauthorized' });
  if (session.user.verified === false) return sendJson(res, 403, { error: 'email_unverified' });

  if (req.method === 'GET') {
    const state = await store.getPlan(session.user.id);
    return sendJson(res, 200, { state: state || null });
  }

  if (!rateLimit(`save:${session.user.id}`, 120, 5 * 60 * 1000)) {
    return sendJson(res, 429, { error: 'too_many_requests' });
  }

  const body = await readJson(req, MAX_STATE);
  const state = body.state;
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    return sendJson(res, 400, { error: 'bad_state' });
  }
  await store.savePlan(session.user.id, state);
  return sendJson(res, 200, { ok: true, savedAt: new Date().toISOString() });
}

/* ------------------------------ التفعيل ------------------------------ */

const VERIFY_HOURS = 24;

/** أساس اللينك: من PUBLIC_URL بس. مبنثقش في هيدر Host لأن المهاجم يقدر يزوّره (لينك تفعيل لموقع تاني). */
function baseUrl() {
  return (process.env.PUBLIC_URL || '').replace(/\/+$/, '');
}

/** التفعيل شغّال بس لو مفتاح الإيميل + المرسل + PUBLIC_URL (https في الإنتاج) متظبطين. غير كده الحسابات بتتفعل تلقائي. */
function verificationEnabled() {
  const base = baseUrl();
  if (!mailer.isEnabled() || !base) return false;
  return IS_PROD ? /^https:\/\//.test(base) : /^https?:\/\//.test(base);
}

/** بيعمل توكن جديد (الهاش بس هو اللي بيتخزن) وبيبعت الإيميل بدون ما يستنى أو يرمي خطأ. */
function sendVerification(req, user) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + VERIFY_HOURS * 3600 * 1000).toISOString();
  const link = `${baseUrl()}/verify?token=${token}`;
  Promise.resolve()
    .then(() => store.createVerifyToken({ tokenHash: sha256(token), userId: user.id, expiresAt }))
    .then(() => mailer.sendMail({ to: user.email, ...mailer.verificationEmail(link, user.name) }))
    .then((r) => {
      if (!r.ok) console.error('[qawem] verification mail failed:', r.error);
    })
    .catch((err) => console.error('[qawem] verification error:', err && err.message));
}

function verifyPage(ok) {
  const title = ok ? 'اتفعّل حسابك ✓' : 'اللينك ده مش شغّال';
  const msg = ok
    ? 'تمام، حسابك اتفعّل. تقدر تكمل على قاوم.'
    : 'اللينك منتهي أو اتستخدم قبل كده. ادخل على قاوم واطلب لينك جديد من زرار «ابعت تاني».';
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} | قاوم</title><style>body{margin:0;font-family:Tahoma,"Segoe UI",system-ui,sans-serif;background:#f6f4ef;color:#1d2a26;display:grid;place-items:center;min-height:100vh;text-align:center;padding:20px}main{max-width:420px}a{display:inline-block;margin-top:14px;background:#1f6b57;color:#fff;padding:10px 24px;border-radius:8px;text-decoration:none}@media(prefers-color-scheme:dark){body{background:#101614;color:#e8efec}}</style></head><body><main><h1>${title}</h1><p>${msg}</p><a href="/">افتح قاوم</a></main></body></html>`;
}

async function handleVerify(req, res, url) {
  if (!rateLimit(`verify:${clientIp(req)}`, 30, 15 * 60 * 1000)) {
    return sendJson(res, 429, { error: 'too_many_requests' });
  }
  const token = url.searchParams.get('token') || '';
  let ok = false;
  if (/^[a-f0-9]{64}$/.test(token)) {
    const userId = await store.consumeVerifyToken(sha256(token));
    if (userId) {
      await store.setVerified(userId);
      ok = true;
    }
  }
  const body = Buffer.from(verifyPage(ok));
  res.writeHead(ok ? 200 : 400, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': body.length,
  });
  res.end(req.method === 'HEAD' ? undefined : body);
}

async function handleResend(req, res) {
  const session = await currentSession(req);
  if (!session) return sendJson(res, 401, { error: 'unauthorized' });
  if (session.user.verified !== false) return sendJson(res, 200, { ok: true, verified: true });
  // حد أقصى 3 مرات في الساعة للحساب، و10 للـIP، عشان محدش يستغلها في سبام
  if (
    !rateLimit(`resend:${session.user.id}`, 3, 60 * 60 * 1000) ||
    !rateLimit(`resend-ip:${clientIp(req)}`, 10, 60 * 60 * 1000)
  ) {
    return sendJson(res, 429, { error: 'too_many_requests' });
  }
  sendVerification(req, session.user);
  return sendJson(res, 200, { ok: true });
}

/* ------------------------------ الزوار ------------------------------ */

let visitSalt = null;

async function handleHit(req, res) {
  if (!rateLimit(`hit:${clientIp(req)}`, 60, 60 * 60 * 1000)) {
    res.writeHead(204);
    return res.end();
  }
  if (!visitSalt) visitSalt = await store.setMetaIfAbsent('visit_salt', crypto.randomBytes(24).toString('hex'));
  const day = new Date().toISOString().slice(0, 10);
  // هوية مجهولة لليوم ده بس: مفيش IP بيتخزن، ومينفعش تتربط بين يوم والتاني بدون الملح
  const vid = sha256(`${visitSalt}|${day}|${clientIp(req)}|${req.headers['user-agent'] || ''}`).slice(0, 24);
  const session = await currentSession(req).catch(() => null);
  await store.recordVisit(day, vid, Boolean(session));
  res.writeHead(204, { 'Cache-Control': 'no-store' });
  res.end();
}

/* ------------------------------ الملفات ------------------------------ */

function serveStatic(req, res, pathname) {
  const rel = pathname === '/' ? '/index.html' : pathname;
  if (/\/\.(?!well-known\/)/.test(rel)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('مش موجود');
  }
  const filePath = path.normalize(path.join(PUBLIC_DIR, rel));
  if (filePath !== PUBLIC_DIR && !filePath.startsWith(PUBLIC_DIR + path.sep)) {
    return sendJson(res, 403, { error: 'forbidden' });
  }
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('مش موجود');
    }
    const ext = path.extname(filePath).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    const noStore = pathname === '/' || rel === '/index.html' || rel === '/sw.js' || rel === '/manifest.webmanifest';
    const longLived = /^\/(fonts|icons|sounds)\//.test(rel);
    const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`;
    const headers = {
      'Content-Type': type,
      'Cache-Control': noStore ? 'no-store' : longLived ? 'public, max-age=2592000' : 'public, max-age=3600',
      ETag: etag,
      Vary: 'Accept-Encoding',
    };
    if (req.headers['if-none-match'] === etag) {
      res.writeHead(304, headers);
      return res.end();
    }
    const wantGzip = COMPRESSIBLE.test(type) && stat.size > 1024 && acceptsGzip(req);
    if (!wantGzip) {
      headers['Content-Length'] = stat.size;
      res.writeHead(200, headers);
      if (req.method === 'HEAD') return res.end();
      return fs.createReadStream(filePath).pipe(res);
    }
    const hit = staticCache.get(filePath);
    const send = (gz) => {
      headers['Content-Encoding'] = 'gzip';
      headers['Content-Length'] = gz.length;
      res.writeHead(200, headers);
      res.end(req.method === 'HEAD' ? undefined : gz);
    };
    if (hit && hit.etag === etag) return send(hit.gz);
    fs.readFile(filePath, (readErr, buf) => {
      if (readErr) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('مش موجود');
      }
      const gz = zlib.gzipSync(buf, { level: 9 });
      staticCache.set(filePath, { etag, gz });
      send(gz);
    });
  });
}

/* ------------------------------ السيرفر ------------------------------ */

const server = http.createServer(async (req, res) => {
  applySecurityHeaders(req, res);

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, `http://${req.headers.host || 'localhost'}`).pathname);
  } catch (_) {
    return sendJson(res, 400, { error: 'bad_url' });
  }

  const mutating = req.method !== 'GET' && req.method !== 'HEAD';
  if (mutating && !sameOrigin(req)) {
    return sendJson(res, 403, { error: 'bad_origin' });
  }

  if (pathname.startsWith('/api/') && !rateLimit(`api:${clientIp(req)}`, 600, 5 * 60 * 1000)) {
    res.setHeader('Retry-After', '300');
    return sendJson(res, 429, { error: 'too_many_requests' });
  }

  try {
    if (pathname === '/api/health') {
      return sendJson(res, 200, { ok: true, store: store.kind, uptime: Math.round(process.uptime()) });
    }

    if (pathname === '/api/auth/signup' && req.method === 'POST') return await handleSignup(req, res);
    if (pathname === '/api/auth/login' && req.method === 'POST') return await handleLogin(req, res);
    if (pathname === '/api/auth/logout' && req.method === 'POST') return await handleLogout(req, res);
    if (pathname === '/api/auth/resend' && req.method === 'POST') return await handleResend(req, res);
    if (pathname === '/api/hit' && req.method === 'POST') return await handleHit(req, res);
    if (pathname === '/api/auth/me' && req.method === 'GET') return await handleMe(req, res);
    if (pathname === '/api/account/delete' && req.method === 'POST') return await handleDeleteAccount(req, res);

    if (pathname === '/api/state') {
      if (req.method === 'GET' || req.method === 'PUT') return await handleState(req, res);
      res.writeHead(405, { Allow: 'GET, PUT' });
      return res.end();
    }

    if (pathname === '/verify' && (req.method === 'GET' || req.method === 'HEAD')) {
      return await handleVerify(req, res, new URL(req.url, 'http://x'));
    }

    if (pathname.startsWith('/api/')) return sendJson(res, 404, { error: 'not_found' });

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return sendJson(res, 405, { error: 'method_not_allowed' });
    }

    return serveStatic(req, res, pathname);
  } catch (err) {
    if (err.code === 'too_large') return sendJson(res, 413, { error: 'too_large' });
    if (err.code === 'bad_json') return sendJson(res, 400, { error: 'bad_json' });
    if (err.code === 'bad_content_type') return sendJson(res, 415, { error: 'bad_content_type' });
    console.error('[qawem]', err && err.message ? err.message : err);
    return sendJson(res, 500, { error: 'server_error' });
  }
});

server.headersTimeout = 15 * 1000;
server.requestTimeout = 30 * 1000;
server.keepAliveTimeout = 5 * 1000;
server.maxHeadersCount = 60;

async function main() {
  await store.init();
  server.listen(PORT, () => {
    console.log(`قاوم شغّال على http://localhost:${PORT} (${store.kind}${IS_PROD ? ', production' : ''})`);
  });
}

main().catch((err) => {
  console.error('فشل التشغيل:', err);
  process.exit(1);
});

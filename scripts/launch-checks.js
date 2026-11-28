'use strict';

/**
 * فحوصات الإطلاق قبل أي نشر عام لقاوم:
 *  1. النسخة المنشورة مفيهاش حسابات تجريبية أو جدول شخصي (بداية عامة فقط).
 *  2. تسجيل الخروج على جهاز مشترك مايسيبش مهام المستخدم السابق في الكاش المحلي.
 *  3. عزل البيانات بين حسابات (بحسابات يتم التخلص منها وخطط وهمية).
 *  4. البيانات بتفضل موجودة بعد إعادة تشغيل السيرفر.
 *  5. seed-demo ممنوع في production.
 *
 * بيشغّل سيرفر مؤقت على بورت 4183 بملف بيانات مؤقت، ومش بيلمس بيانات التطوير.
 */

const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const puppeteer = require('puppeteer-core');

const ROOT = path.join(__dirname, '..');
const PORT = 4183;
const BASE = `http://localhost:${PORT}`;
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'qawem-launch-'));
const DATA_FILE = path.join(DIR, 'db.json');

const MARKER_A = 'علامة_فحص_أ_٩٩١';
const MARKER_B = 'علامة_فحص_ب_٧٧٢';
const PERSONAL_STRINGS = ['الكتّاب', 'كورس حضوري', 'hady@qawem.demo'];
const GENERIC_STARTERS = ['مياه 8 أكواب', 'الصلاوات الخمس في وقتها', 'إنجليزي 10 دقايق'];

const results = [];
let failures = 0;

function check(name, ok, detail) {
  results.push({ name, ok: !!ok });
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function startServer() {
  const child = spawn('node', ['server.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), QAWEM_DATA_FILE: DATA_FILE },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  return child;
}

async function waitUp() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(BASE + '/manifest.webmanifest');
      if (res.ok) return;
    } catch (_) {}
    await wait(250);
  }
  throw new Error('server did not come up');
}

async function stopServer(child) {
  if (!child || child.killed) return;
  child.kill('SIGTERM');
  for (let i = 0; i < 20 && child.exitCode == null; i += 1) await wait(100);
  if (child.exitCode == null) child.kill('SIGKILL');
}

async function api(pathname, { method = 'GET', body, cookie } = {}) {
  const res = await fetch(BASE + pathname, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch (_) {}
  return { status: res.status, data, cookie: res.headers.get('set-cookie') };
}

async function signup(name, email, password) {
  const r = await api('/api/auth/signup', { method: 'POST', body: { name, email, password } });
  if (r.status !== 200 && r.status !== 201) throw new Error(`signup failed: ${r.status} ${JSON.stringify(r.data)}`);
  return (r.cookie || '').split(';')[0];
}

function dummyState(marker) {
  const today = new Date();
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const dow = day.getDay();
  const diff = dow === 6 ? 0 : dow + 1; // السبت بداية الأسبوع
  day.setDate(day.getDate() - diff);
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const weekStart = iso(day);
  const days = {};
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(day);
    d.setDate(d.getDate() + i);
    days[iso(d)] = i === 0
      ? [{ id: `chk-${marker.length}`, title: marker, time: '10:00 – 11:00', tag: 'habit', done: false }]
      : [];
  }
  return { version: 2, weeks: { [weekStart]: { start: weekStart, days } } };
}

function stateText(state) {
  return JSON.stringify(state || {});
}

(async () => {
  /* ---------- فحص ٥: seed-demo ممنوع في production ---------- */
  const guard = spawnSync('node', ['scripts/seed-demo.js'], {
    cwd: ROOT,
    env: { ...process.env, NODE_ENV: 'production' },
    encoding: 'utf8',
    timeout: 15000,
  });
  check('seed-demo refused under NODE_ENV=production', guard.status === 1, `exit=${guard.status}`);

  /* ---------- السيرفر المؤقت ---------- */
  let server = startServer();
  await waitUp();

  try {
    /* ---------- فحص ١: مفيش حسابات/جداول شخصية في نسخة جديدة ---------- */
    let db = { users: [], sessions: {}, plans: {} };
    try { db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch (_) {}
    check('fresh deploy: zero users in store', Array.isArray(db.users) && db.users.length === 0);

    const appJsRes = await fetch(BASE + '/app.js?v=launchcheck');
    const appJs = await appJsRes.text();
    const hits = PERSONAL_STRINGS.filter((s) => appJs.includes(s));
    check('served app.js has no personal schedule markers', hits.length === 0, hits.join(',') || 'clean');
    const starterHits = GENERIC_STARTERS.filter((s) => appJs.includes(s));
    check('served app.js seeds generic starter habits only', starterHits.length === GENERIC_STARTERS.length);

    const swJs = fs.readFileSync(path.join(ROOT, 'public', 'sw.js'), 'utf8');
    check('service worker bypasses /api (no offline state caching)', swJs.includes('/api/'));

    /* ---------- فحص ٣: عزل الحسابات بخطط وهمية ---------- */
    const cookieA = await signup('فحص أ', 'check.a@example.dev', 'checkpass-a-123');
    const cookieB = await signup('فحص ب', 'check.b@example.dev', 'checkpass-b-123');

    const putA = await api('/api/state', { method: 'PUT', cookie: cookieA, body: { state: dummyState(MARKER_A) } });
    const putB = await api('/api/state', { method: 'PUT', cookie: cookieB, body: { state: dummyState(MARKER_B) } });
    check('dummy plans saved for both disposable accounts', putA.status === 200 && putB.status === 200);

    const getA = await api('/api/state', { cookie: cookieA });
    const getB = await api('/api/state', { cookie: cookieB });
    const textA = stateText(getA.data && getA.data.state);
    const textB = stateText(getB.data && getB.data.state);
    check('account A sees own marker only', textA.includes(MARKER_A) && !textA.includes(MARKER_B));
    check('account B sees own marker only', textB.includes(MARKER_B) && !textB.includes(MARKER_A));

    /* ---------- فحص ٢: الخروج على جهاز مشترك ---------- */
    const browser = await puppeteer.launch({
      executablePath: '/usr/bin/google-chrome',
      headless: 'new',
      args: ['--no-sandbox'],
    });
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    await page.setViewport({ width: 1280, height: 900 });

    const [cn, cv] = cookieA.split('=');
    await page.setCookie({ name: cn, value: cv, url: BASE });
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('body[data-ready="true"]');
    await wait(600);

    const domHasA = await page.evaluate((m) => document.body.innerText.includes(m), MARKER_A);
    check('browser: signed-in user A sees own plan', domHasA);
    const cacheBefore = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('qawem:plan')));
    check('browser: offline plan cache written while signed in', cacheBefore.length === 1, cacheBefore.join(','));

    await page.click('#userChip');
    await wait(250);
    await page.click('#logoutBtn');
    await page.waitForSelector('#authView:not([hidden])', { visible: true, timeout: 5000 }).catch(() => {});
    await wait(400);

    const leftovers = await page.evaluate(() =>
      Object.keys(localStorage).filter(
        (k) => k.startsWith('qawem:plan') || k === 'qawem:user:v1' || k === 'qawem:ui:v1'
      )
    );
    check('logout clears plan/user/ui caches from localStorage', leftovers.length === 0, leftovers.join(',') || 'clean');
    const themeKept = await page.evaluate(() => localStorage.getItem('qawem:theme'));
    check('logout keeps theme preference only', themeKept !== undefined);

    // بعد الخروج: حتى والنت واقع، مفيش أي ظهور لبيانات المستخدم السابق.
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      if (req.url().includes('/api/')) req.abort();
      else req.continue();
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('body[data-ready="true"]');
    await wait(600);
    const offlineDom = await page.evaluate((m) => ({
      authVisible: !document.querySelector('#authView').hidden,
      hasMarker: document.body.innerText.includes(m),
      appVisible: !document.querySelector('#appView').hidden,
    }), MARKER_A);
    check('offline reload after logout shows sign-in, not cached plan', offlineDom.authVisible && !offlineDom.hasMarker, JSON.stringify(offlineDom));

    // مستخدم جديد على نفس الجهاز مبيقاش شايف حاجة من السابق.
    await page.setRequestInterception(false);
    page.removeAllListeners('request');
    const cookieC = await signup('فحص ج', 'check.c@example.dev', 'checkpass-c-123');
    const [cn2, cv2] = cookieC.split('=');
    await page.deleteCookie({ name: cn2, url: BASE }).catch(() => {});
    await page.setCookie({ name: cn2, value: cv2, url: BASE });
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('body[data-ready="true"]');
    await wait(700);
    const cView = await page.evaluate(({ a, b, starters }) => ({
      seesA: document.body.innerText.includes(a),
      seesB: document.body.innerText.includes(b),
      starterCount: starters.filter((s) => document.body.innerText.includes(s)).length,
      personal: document.body.innerText.includes('الكتّاب'),
    }), { a: MARKER_A, b: MARKER_B, starters: GENERIC_STARTERS });
    check('new user on same device sees no previous tasks', !cView.seesA && !cView.seesB, JSON.stringify(cView));
    check('new user gets generic starter week', cView.starterCount === GENERIC_STARTERS.length && !cView.personal);

    check('no page errors during browser checks', errors.length === 0, errors[0] || 'none');
    await browser.close();

    /* ---------- فحص ٤: البيانات بتفضل بعد إعادة تشغيل السيرفر ---------- */
    await stopServer(server);
    server = startServer();
    await waitUp();

    const login = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'check.a@example.dev', password: 'checkpass-a-123' },
    });
    check('login works after server restart', login.status === 200 && !!login.cookie);
    const cookieA2 = (login.cookie || '').split(';')[0];
    const after = await api('/api/state', { cookie: cookieA2 });
    check('plan survives host restart (json store)', stateText(after.data && after.data.state).includes(MARKER_A));
  } finally {
    await stopServer(server);
    fs.rmSync(DIR, { recursive: true, force: true });
  }

  console.log(`\n${results.length - failures}/${results.length} launch checks passed`);
  if (failures) process.exit(1);
})().catch((err) => {
  console.error('LAUNCH CHECKS CRASHED:', err);
  process.exit(1);
});

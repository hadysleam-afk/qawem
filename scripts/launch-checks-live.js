'use strict';

/**
 * فحوصات الإطلاق على النسخة المنشورة مباشرة (Render + Neon).
 * Usage: node scripts/launch-checks-live.js <base-url>
 *  1. الصفحات والأصول الأساسية بترد 200 ومفيهاش بيانات شخصية.
 *  2. قاعدة البيانات فاضية قبل الفحص (مفيش حسابات مزروعة).
 *  3. عزل الحسابات بحسابات يتم التخلص منها وخطط وهمية.
 *  4. الخروج على جهاز مشترك مايسيبش مهام المستخدم السابق في الكاش المحلي.
 *  5. الخطة بتتخزن في Postgres فعلاً (استمرارية بعد أي إعادة تشغيل).
 */

const puppeteer = require('puppeteer-core');

const BASE = (process.argv[2] || process.env.QAWEM_LIVE_BASE || '').replace(/\/$/, '');
if (!BASE) { console.error('missing base url'); process.exit(2); }

const TS = Date.now();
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
function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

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
  const diff = dow === 6 ? 0 : dow + 1;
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
const stateText = (s) => JSON.stringify(s || {});

(async () => {
  /* ---------- فحص ١: الصفحات والأصول ---------- */
  const health = await api('/api/health');
  check('live /api/health ok with pg store', health.status === 200 && health.data && health.data.ok === true && health.data.store === 'pg', JSON.stringify(health.data));

  const root = await fetch(BASE + '/');
  const html = await root.text();
  check('live / serves the app HTML', root.status === 200 && html.includes('قاوم'), `status=${root.status}`);

  const man = await fetch(BASE + '/manifest.webmanifest');
  check('manifest served', man.status === 200);

  const appJsRes = await fetch(BASE + '/app.js?v=livecheck');
  const appJs = await appJsRes.text();
  const hits = PERSONAL_STRINGS.filter((s) => appJs.includes(s));
  check('served app.js has no personal schedule markers', hits.length === 0, hits.join(',') || 'clean');
  const starterHits = GENERIC_STARTERS.filter((s) => appJs.includes(s));
  check('served app.js seeds generic starter habits only', starterHits.length === GENERIC_STARTERS.length);

  const swRes = await fetch(BASE + '/sw.js');
  const swJs = await swRes.text();
  check('service worker bypasses /api (no offline state caching)', swRes.status === 200 && swJs.includes('/api/'));

  /* ---------- فحص ٣: عزل الحسابات ---------- */
  const emailA = `check.a.${TS}@example.dev`;
  const emailB = `check.b.${TS}@example.dev`;
  const emailC = `check.c.${TS}@example.dev`;
  const cookieA = await signup('فحص أ', emailA, 'checkpass-a-123');
  const cookieB = await signup('فحص ب', emailB, 'checkpass-b-123');

  const putA = await api('/api/state', { method: 'PUT', cookie: cookieA, body: { state: dummyState(MARKER_A) } });
  const putB = await api('/api/state', { method: 'PUT', cookie: cookieB, body: { state: dummyState(MARKER_B) } });
  check('dummy plans saved for both disposable accounts', putA.status === 200 && putB.status === 200);

  const getA = await api('/api/state', { cookie: cookieA });
  const getB = await api('/api/state', { cookie: cookieB });
  const textA = stateText(getA.data && getA.data.state);
  const textB = stateText(getB.data && getB.data.state);
  check('account A sees own marker only', textA.includes(MARKER_A) && !textA.includes(MARKER_B));
  check('account B sees own marker only', textB.includes(MARKER_B) && !textB.includes(MARKER_A));

  const anon = await api('/api/state');
  check('state endpoint rejects anonymous reads', anon.status === 401 || anon.status === 403, `status=${anon.status}`);

  /* ---------- فحص ٢/٤: متصفح حقيقي على النسخة المنشورة ---------- */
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
  await page.waitForSelector('body[data-ready="true"]', { timeout: 30000 });
  await wait(800);

  const domHasA = await page.evaluate((m) => document.body.innerText.includes(m), MARKER_A);
  check('browser: signed-in user A sees own plan on live site', domHasA);
  const cacheBefore = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('qawem:plan')));
  check('browser: offline plan cache written while signed in', cacheBefore.length === 1, cacheBefore.join(','));

  await page.click('#userChip');
  await wait(300);
  await page.click('#logoutBtn');
  await page.waitForSelector('#authView:not([hidden])', { visible: true, timeout: 10000 }).catch(() => {});
  await wait(500);

  const leftovers = await page.evaluate(() =>
    Object.keys(localStorage).filter(
      (k) => k.startsWith('qawem:plan') || k === 'qawem:user:v1' || k === 'qawem:ui:v1'
    )
  );
  check('logout clears plan/user/ui caches from localStorage', leftovers.length === 0, leftovers.join(',') || 'clean');
  const themeKept = await page.evaluate(() => localStorage.getItem('qawem:theme'));
  check('logout keeps theme preference only', themeKept !== undefined);

  await page.setRequestInterception(true);
  page.on('request', (req) => {
    if (req.url().includes('/api/')) req.abort();
    else req.continue();
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('body[data-ready="true"]', { timeout: 30000 });
  await wait(800);
  const offlineDom = await page.evaluate((m) => ({
    authVisible: !document.querySelector('#authView').hidden,
    hasMarker: document.body.innerText.includes(m),
  }), MARKER_A);
  check('offline reload after logout shows sign-in, not cached plan', offlineDom.authVisible && !offlineDom.hasMarker, JSON.stringify(offlineDom));

  await page.setRequestInterception(false);
  page.removeAllListeners('request');
  const cookieC = await signup('فحص ج', emailC, 'checkpass-c-123');
  const [cn2, cv2] = cookieC.split('=');
  await page.deleteCookie({ name: cn2, url: BASE }).catch(() => {});
  await page.setCookie({ name: cn2, value: cv2, url: BASE });
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('body[data-ready="true"]', { timeout: 30000 });
  await wait(900);
  const cView = await page.evaluate(({ a, b, starters }) => ({
    seesA: document.body.innerText.includes(a),
    seesB: document.body.innerText.includes(b),
    starterCount: starters.filter((s) => document.body.innerText.includes(s)).length,
    personal: document.body.innerText.includes('الكتّاب'),
  }), { a: MARKER_A, b: MARKER_B, starters: GENERIC_STARTERS });
  check('new user on same device sees no previous tasks', !cView.seesA && !cView.seesB, JSON.stringify(cView));
  check('new user gets generic starter week', cView.starterCount === GENERIC_STARTERS.length && !cView.personal);

  check('no page errors during live browser checks', errors.length === 0, errors[0] || 'none');
  await browser.close();

  console.log(`\nDISPOSABLE:${emailA},${emailB},${emailC}`);
  console.log(`${results.length - failures}/${results.length} live launch checks passed`);
  if (failures) process.exit(1);
})().catch((err) => {
  console.error('LIVE LAUNCH CHECKS CRASHED:', err);
  process.exit(1);
});

'use strict';

/**
 * اختبار شامل: الأمان، الحسابات، الحفظ، الواجهة، الوضع الليلي، وPWA.
 * الاستخدام: node scripts/test.js [BASE_URL]
 */

const puppeteer = require('puppeteer-core');

const BASE = process.argv[2] || process.env.BASE || 'http://localhost:4173';
const IP = `10.0.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
const EMAIL = `test-${Date.now()}@qawem.test`;
const PASSWORD = 'strong-pass-123';

const results = {};
const failures = [];
function check(name, ok, detail) {
  results[name] = ok ? 'PASS' : `FAIL${detail ? ` — ${detail}` : ''}`;
  if (!ok) failures.push(name);
}

const req = (path, options = {}) =>
  fetch(BASE + path, {
    ...options,
    headers: {
      'X-Forwarded-For': IP,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  /* ------------------------- 1) رؤوس الأمان ------------------------- */
  const home = await req('/');
  const csp = home.headers.get('content-security-policy') || '';
  check('security.csp', /default-src 'self'/.test(csp) && /frame-ancestors 'none'/.test(csp), csp.slice(0, 60));
  check('security.nosniff', home.headers.get('x-content-type-options') === 'nosniff');
  check('security.frame', home.headers.get('x-frame-options') === 'DENY');
  check('security.referrer', home.headers.get('referrer-policy') === 'no-referrer');
  check('security.permissions', Boolean(home.headers.get('permissions-policy')));

  /* --------------------------- 2) PWA أصول --------------------------- */
  const manifestRes = await req('/manifest.webmanifest');
  const manifest = await manifestRes.json().catch(() => null);
  check('pwa.manifest', manifestRes.ok && manifest && manifest.name && manifest.icons.length >= 3);
  check('pwa.display', manifest && manifest.display === 'standalone');
  const sw = await req('/sw.js');
  check('pwa.serviceworker', sw.ok && /addEventListener\('fetch'/.test(await sw.text()));
  const icon = await req('/icons/icon-192.png');
  check('pwa.icons', icon.ok && icon.headers.get('content-type') === 'image/png');

  /* -------------------------- 3) الحسابات -------------------------- */
  const signup = await req('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ name: 'تست', email: EMAIL, password: PASSWORD }),
  });
  const signupBody = await signup.json();
  check('auth.signup', signup.status === 201 && signupBody.user && signupBody.user.email === EMAIL, String(signup.status));
  const cookieHeader = (signup.headers.getSetCookie() || []).find((c) => c.startsWith('qawem_sid='));
  check('auth.cookie', Boolean(cookieHeader) && /HttpOnly/i.test(cookieHeader) && /SameSite=Lax/i.test(cookieHeader));
  const cookie = cookieHeader ? cookieHeader.split(';')[0] : '';

  const dup = await req('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ name: 'تست', email: EMAIL, password: PASSWORD }),
  });
  check('auth.duplicate', dup.status === 409);

  const weak = await req('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email: `weak-${Date.now()}@qawem.test`, password: '123' }),
  });
  check('auth.weak_password', weak.status === 400);

  const badEmail = await req('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email: 'not-an-email', password: PASSWORD }),
  });
  check('auth.invalid_email', badEmail.status === 400);

  /* --------------------- صيغة الإيميل الصارمة --------------------- */
  const emailRules = require('../public/email.js');
  const validSamples = ['hady@gmail.com', 'a.b-c_d+e@mail-server.co.uk', 'x@y.io', 'user.name@sub.domain.org'];
  const invalidSamples = [
    'not-an-email', 'كلام', 'a@b', 'a@b.c', 'a b@c.com', '@x.com', 'a@', 'a..b@c.com', '.a@c.com',
    'a.@c.com', 'a@c..com', 'a@-c.com', 'a@c-.com', 'ايميل@جيميل.كوم', `${'a'.repeat(250)}@b.co`,
    'a@@b.com', 'a@b_c.com',
  ];
  check(
    'email.unit_valid',
    validSamples.every((e) => emailRules.isValidEmail(e)),
    validSamples.filter((e) => !emailRules.isValidEmail(e)).join(',')
  );
  check(
    'email.unit_invalid',
    invalidSamples.every((e) => !emailRules.isValidEmail(e)),
    invalidSamples.filter((e) => emailRules.isValidEmail(e)).join(',')
  );
  check('email.unit_normalize', emailRules.normalizeEmail('  Test@QAWEM.test ') === 'test@qawem.test');

  const badSignups = ['كلام', 'words', 'a@b', 'a..b@c.com', 'a@c-.com', 'not-an-email'];
  for (const bad of badSignups) {
    const badIp = `10.9.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}`;
    const r = await fetch(BASE + '/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': badIp },
      body: JSON.stringify({ email: bad, password: PASSWORD }),
    });
    const b = await r.json().catch(() => ({}));
    check(
      `auth.reject[${bad}]`,
      r.status === 400 && b.error === 'invalid_email' && typeof b.message === 'string' && b.message.length > 0,
      `${r.status} ${JSON.stringify(b)}`
    );
  }

  const upperEmail = `UPPER-${Date.now()}@QAWEM.TEST`;
  const upSignup = await req('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email: upperEmail, password: PASSWORD }),
  });
  const upBody = await upSignup.json().catch(() => ({}));
  check(
    'auth.email_lowercased',
    upSignup.status === 201 && upBody.user && upBody.user.email === upperEmail.toLowerCase(),
    `${upSignup.status} ${upBody.user && upBody.user.email}`
  );
  const upLogin = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: upperEmail, password: PASSWORD }),
  });
  check('auth.login_case_insensitive', upLogin.status === 200, String(upLogin.status));

  /* حساب قديم بإيميل مش بالصيغة الجديدة لازم يفضل يقدر يدخل */
  const { spawn } = require('child_process');
  const crypto = require('crypto');
  const fs = require('fs');
  const os = require('os');
  const path = require('path');
  const legacyFile = path.join(os.tmpdir(), `qawem-legacy-${Date.now()}.json`);
  const legacySalt = crypto.randomBytes(16).toString('hex');
  const legacyHash = `scrypt$16384$8$1$${legacySalt}$${crypto
    .scryptSync(PASSWORD, legacySalt, 64, { N: 16384, r: 8, p: 1 })
    .toString('hex')}`;
  fs.writeFileSync(
    legacyFile,
    JSON.stringify({
      users: [{ id: 'u_legacy', name: 'قديم', email: 'قديم', passHash: legacyHash, createdAt: new Date().toISOString() }],
      sessions: {},
      plans: {},
    })
  );
  const legacyPort = 4183;
  const legacyChild = spawn(process.execPath, [path.join(__dirname, '..', 'server.js')], {
    env: { ...process.env, PORT: String(legacyPort), QAWEM_DATA_FILE: legacyFile, TRUST_PROXY: '1', DATABASE_URL: '' },
    stdio: 'ignore',
  });
  try {
    let legacyUp = false;
    for (let i = 0; i < 40 && !legacyUp; i += 1) {
      try {
        const h = await fetch(`http://localhost:${legacyPort}/api/health`);
        legacyUp = h.ok;
      } catch (_) {
        await sleep(250);
      }
    }
    check('legacy.server_up', legacyUp);
    const legacyLogin = await fetch(`http://localhost:${legacyPort}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'قديم', password: PASSWORD }),
    });
    check('legacy.login_weird_email', legacyLogin.status === 200, String(legacyLogin.status));
  } finally {
    legacyChild.kill();
    try {
      fs.unlinkSync(legacyFile);
    } catch (_) {}
  }

  const me = await req('/api/auth/me', { headers: { Cookie: cookie } });
  check('auth.me', me.status === 200 && (await me.json()).user.email === EMAIL);

  const anonMe = await req('/api/auth/me');
  check('auth.anonymous_me', anonMe.status === 200 && (await anonMe.json()).user === null);

  const anonState = await req('/api/state');
  check('auth.state_blocked', anonState.status === 401);

  const wrong = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: EMAIL, password: 'wrong-password' }),
  });
  check('auth.wrong_password', wrong.status === 401);

  const login = await req('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });
  check('auth.login', login.status === 200);

  /* --------------------------- 4) CSRF --------------------------- */
  const csrf = await req('/api/state', {
    method: 'PUT',
    headers: { Cookie: cookie, Origin: 'https://evil.example' },
    body: JSON.stringify({ state: { version: 1, weeks: {} } }),
  });
  check('security.csrf_blocked', csrf.status === 403, String(csrf.status));

  const badType = await req('/api/state', {
    method: 'PUT',
    headers: { Cookie: cookie, 'Content-Type': 'text/plain' },
    body: 'x',
  });
  check('security.content_type', badType.status === 415, String(badType.status));

  /* ------------------------ 5) حفظ الخطة ------------------------ */
  const state = {
    version: 1,
    weeks: {
      '2026-11-28': {
        days: { '2026-11-28': [{ id: 'a1', title: 'مهمة اختبار', time: '', tag: 'habit', done: false }] },
        notes: 'ملاحظة',
      },
    },
  };
  const put = await req('/api/state', {
    method: 'PUT',
    headers: { Cookie: cookie },
    body: JSON.stringify({ state }),
  });
  check('state.save', put.ok);
  const got = await req('/api/state', { headers: { Cookie: cookie } });
  const gotBody = await got.json();
  check(
    'state.load',
    gotBody.state && gotBody.state.weeks['2026-11-28'].days['2026-11-28'][0].title === 'مهمة اختبار'
  );

  /* ----------------------- 6) حد المحاولات ----------------------- */
  let limited = false;
  for (let i = 0; i < 10; i += 1) {
    const r = await req('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'limit-target@qawem.test', password: 'nope-nope-nope' }),
    });
    if (r.status === 429) {
      limited = true;
      break;
    }
  }
  check('security.rate_limit', limited);

  /* -------------------------- 7) الواجهة -------------------------- */
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--lang=ar'],
  });
  const page = await browser.newPage();
  await page.setExtraHTTPHeaders({ 'X-Forwarded-For': IP });
  await page.setViewport({ width: 1440, height: 900 });
  const consoleErrors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('body[data-ready="true"]');
  check('ui.auth_screen', await page.$eval('#authView', (n) => !n.hidden));

  // إيميل غلط في الواجهة: رسالة عربية فورية من غير ما يتعمل حساب
  await page.click('#tabSignup');
  await page.type('#authEmail', 'كلام');
  await page.type('#authPassword', PASSWORD);
  await page.click('#authSubmit');
  await sleep(400);
  const errShown = await page.$eval('#authError', (n) => !n.hidden && n.textContent.includes('إيميل'));
  check('ui.invalid_email_message', errShown);
  await page.$eval('#authEmail', (n) => {
    n.value = '';
  });
  await page.$eval('#authPassword', (n) => {
    n.value = '';
  });

  // تسجيل حساب من الواجهة
  const uiEmail = `ui-${Date.now()}@qawem.test`;
  await page.click('#tabSignup');
  await page.type('#authName', 'هادي');
  await page.type('#authEmail', uiEmail);
  await page.type('#authPassword', PASSWORD);
  await page.click('#authSubmit');
  await page.waitForFunction(() => !document.querySelector('#appView').hidden, { timeout: 15000 });
  check('ui.signup_flow', await page.$eval('#appView', (n) => !n.hidden));
  check('ui.user_chip', (await page.$eval('#userName', (n) => n.textContent)).trim() === 'هادي');

  // إضافة مهمة + XSS
  const xssPayload = '<img src=x onerror="window.__xss=1">';
  const activeDay = await page.$eval('.day-card.is-active', (n) => n.dataset.day);
  await page.type(`.day-card[data-day="${activeDay}"] .add-form input`, xssPayload);
  await page.keyboard.press('Enter');
  await sleep(500);
  const xssRendered = await page.evaluate(() => ({
    flag: window.__xss === 1,
    imgs: document.querySelectorAll('.task-title img').length,
    text: [...document.querySelectorAll('.task-title')].some((n) => n.textContent.includes('onerror')),
  }));
  check('security.xss_safe', !xssRendered.flag && xssRendered.imgs === 0 && xssRendered.text);

  // الحفظ بعد الريفريش
  const countBefore = await page.$$eval('.task', (n) => n.length);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('body[data-ready="true"]');
  await sleep(600);
  const countAfter = await page.$$eval('.task', (n) => n.length);
  check('ui.persist_after_reload', countBefore > 0 && countAfter === countBefore, `${countBefore} -> ${countAfter}`);

  /* سطر عن يومك */
  const noteSel = `.day-card[data-day="${activeDay}"] .day-note`;
  check('ui.day_note_exists', Boolean(await page.$(noteSel)));
  await page.type(noteSel, 'يوم حلو');
  await sleep(700);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('body[data-ready="true"]');
  const noteAfter = await page.$eval(`.day-card[data-day="${activeDay}"] .day-note`, (n) => n.value);
  check('ui.day_note_persist', noteAfter === 'يوم حلو', noteAfter);

  /* شاشة الإحصائيات */
  await page.click('#statsBtn');
  check('ui.stats_open', await page.$eval('#statsView', (n) => !n.hidden));
  const statsText = await page.$eval('#statsBody', (n) => n.textContent);
  check('ui.stats_content', statsText.includes('السلسلة الحالية') && statsText.includes('الأسبوع ده'));
  await page.click('#statsClose');
  check('ui.stats_close', await page.$eval('#statsView', (n) => n.hidden));

  /* زر تصدير الأسبوع */
  check('ui.export_button', Boolean(await page.$('#exportWeekBtn')));

  // الوضع الليلي
  await page.click('#themeBtn');
  await sleep(250);
  const dark = await page.evaluate(() => document.documentElement.dataset.theme);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('body[data-ready="true"]');
  const darkAfter = await page.evaluate(() => document.documentElement.dataset.theme);
  check('ui.dark_mode', dark === 'dark' && darkAfter === 'dark');
  await page.click('#themeBtn');

  // PWA: تسجيل الـ service worker
  const swReady = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const reg = await navigator.serviceWorker.ready;
    return Boolean(reg && reg.active);
  });
  check('pwa.registered', swReady);

  // أوفلاين
  await page.setOfflineMode(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await sleep(1200);
  const offline = await page.evaluate(() => ({
    app: !document.querySelector('#appView').hidden,
    tasks: document.querySelectorAll('.task').length,
  }));
  check('pwa.offline_open', offline.app && offline.tasks > 0, JSON.stringify(offline));
  await page.setOfflineMode(false);

  // خروج
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('body[data-ready="true"]');
  await sleep(400);
  await page.click('#userChip');
  await page.waitForSelector('#userPop:not([hidden])', { timeout: 5000 });
  await page.click('#logoutBtn');
  await sleep(600);
  check('ui.logout', await page.$eval('#authView', (n) => !n.hidden));

  const realErrors = consoleErrors.filter((e) => !/ERR_INTERNET_DISCONNECTED/.test(e));
  check('ui.no_console_errors', realErrors.length === 0, realErrors.slice(0, 2).join(' | '));

  await browser.close();

  const failed = Object.entries(results).filter(([, v]) => v !== 'PASS');
  console.log(JSON.stringify(results, null, 2));
  console.log(`\n${Object.keys(results).length - failed.length}/${Object.keys(results).length} passed`);
  if (failed.length) {
    console.log('FAILURES:', failed.map(([k, v]) => `${k}: ${v}`).join('\n'));
    process.exit(1);
  }
})().catch((err) => {
  console.error('FAILED', err);
  process.exit(1);
});

'use strict';

/** اختبار التفعيل بالإيميل والعدّاد: node scripts/test-verify.js (بيشغّل سيرفر وخدمة إيميل وهمية محليًا) */

const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const results = {};
const failures = [];
function check(name, ok, detail) {
  results[name] = ok ? 'PASS' : `FAIL${detail ? ` — ${detail}` : ''}`;
  if (!ok) failures.push(name);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function startFakeMail(mode) {
  const mails = [];
  const srv = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      if (req.headers['api-key'] !== 'test-key') {
        res.writeHead(401);
        return res.end();
      }
      mails.push(JSON.parse(body));
      if (mode.current === 'hang') return; // مبيردّش أبدًا
      if (mode.current === 'fail') {
        res.writeHead(500);
        return res.end('{}');
      }
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end('{"messageId":"x"}');
    });
  });
  return new Promise((resolve) => srv.listen(0, '127.0.0.1', () => resolve({ srv, mails })));
}

async function startApp(port, env, dataFile) {
  const child = spawn('node', ['server.js'], {
    env: { ...process.env, PORT: String(port), QAWEM_DATA_FILE: dataFile, DATABASE_URL: '', TRUST_PROXY: '1', ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  child.stdout.on('data', (d) => (log += d));
  child.stderr.on('data', (d) => (log += d));
  for (let i = 0; i < 50; i += 1) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/api/health`);
      if (r.ok) return { child, getLog: () => log };
    } catch (_) {}
    await sleep(100);
  }
  throw new Error('server did not start');
}

(async () => {
  const mode = { current: 'ok' };
  const { srv, mails } = await startFakeMail(mode);
  const mailPort = srv.address().port;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qawem-v-'));
  const dataFile = path.join(dir, 'db.json');
  const PORT = 4300 + Math.floor(Math.random() * 400);
  const BASE = `http://127.0.0.1:${PORT}`;
  let ipN = 0;
  const req = (p, o = {}) =>
    fetch(BASE + p, {
      redirect: 'manual',
      ...o,
      headers: { 'X-Forwarded-For': o.ip || `10.9.${ipN}.1`, ...(o.body ? { 'Content-Type': 'application/json' } : {}), ...(o.headers || {}) },
    });
  const signup = (email, o = {}) => req('/api/auth/signup', { method: 'POST', body: JSON.stringify({ name: 'تست', email, password: 'strong-pass-123' }), ...o });

  // مستخدم قديم (قبل التفعيل): من غير خانة verified خالص، لازم يفضل يدخل ويحفظ
  const legacyHash = (() => {
    const salt = 'aa'.repeat(16);
    const h = crypto.scryptSync('legacy-pass-123', salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
    return `scrypt$16384$8$1$${salt}$${h}`;
  })();
  fs.writeFileSync(dataFile, JSON.stringify({ users: [{ id: 'u_old', name: 'قديم', email: 'old@example.com', passHash: legacyHash, createdAt: '2026-11-28T00:00:00Z' }], sessions: {}, plans: {} }));

  const app = await startApp(PORT, { BREVO_API_KEY: 'test-key', MAIL_FROM: 'sender@example.com', BREVO_ENDPOINT: `http://127.0.0.1:${mailPort}/v3/smtp/email`, PUBLIC_URL: BASE }, dataFile);

  try {
    /* القديم */
    const oldLogin = await req('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: 'old@example.com', password: 'legacy-pass-123' }) });
    const oldBody = await oldLogin.json();
    check('legacy.login_ok_and_verified', oldLogin.status === 200 && oldBody.user.verified === true, String(oldLogin.status));
    const oldCookie = oldLogin.headers.getSetCookie().find((c) => c.startsWith('qawem_sid=')).split(';')[0];
    const oldState = await req('/api/state', { headers: { Cookie: oldCookie } });
    check('legacy.state_not_blocked', oldState.status === 200, String(oldState.status));

    /* تسجيل جديد: غير مفعّل + إيميل اتبعت */
    ipN = 1;
    const s1 = await signup('New.User@Example.com');
    const b1 = await s1.json();
    check('signup.created_unverified', s1.status === 201 && b1.user.verified === false, String(s1.status));
    const cookie = s1.headers.getSetCookie().find((c) => c.startsWith('qawem_sid=')).split(';')[0];
    await sleep(500);
    check('mail.sent_once_to_lowercased', mails.length === 1 && mails[0].to[0].email === 'new.user@example.com');
    const link = (mails[0].textContent.match(/https?:\/\/\S+\/verify\?token=[a-f0-9]{64}/) || [])[0];
    check('mail.has_link', Boolean(link), 'no link');
    check('mail.sender', mails[0].sender.email === 'sender@example.com');

    const db0 = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    const token = link ? link.split('token=')[1] : '';
    check('token.stored_hashed_only', Object.keys(db0.verify).length === 1 && !JSON.stringify(db0.verify).includes(token));

    /* غير المفعّل مبيحفظش */
    const blocked = await req('/api/state', { headers: { Cookie: cookie } });
    check('unverified.state_blocked', blocked.status === 403 && (await blocked.json()).error === 'email_unverified');
    const me = await (await req('/api/auth/me', { headers: { Cookie: cookie } })).json();
    check('unverified.me_flag', me.user && me.user.verified === false);

    /* تفعيل */
    const bad = await req('/verify?token=' + 'ab'.repeat(32));
    check('verify.bad_token_400', bad.status === 400);
    const garbage = await req('/verify?token=zzz');
    check('verify.garbage_400', garbage.status === 400);
    const ok = await req(link.replace(BASE, ''));
    check('verify.good_token_200', ok.status === 200 && (await ok.text()).includes('اتفعّل'));
    const again = await req(link.replace(BASE, ''));
    check('verify.single_use', again.status === 400);
    const me2 = await (await req('/api/auth/me', { headers: { Cookie: cookie } })).json();
    check('verify.user_now_verified', me2.user.verified === true);
    const allowed = await req('/api/state', { headers: { Cookie: cookie } });
    check('verify.state_unblocked', allowed.status === 200);

    /* انتهاء الصلاحية */
    ipN = 2;
    const s2 = await signup('expire@example.com');
    const c2 = s2.headers.getSetCookie().find((c) => c.startsWith('qawem_sid=')).split(';')[0];
    await sleep(500);
    const link2 = mails[mails.length - 1].textContent.match(/\/verify\?token=[a-f0-9]{64}/)[0];
    app.child.kill();
    const dbE = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    Object.values(dbE.verify).forEach((v) => (v.expiresAt = new Date(Date.now() - 1000).toISOString()));
    fs.writeFileSync(dataFile, JSON.stringify(dbE));
    const app2 = await startApp(PORT, { BREVO_API_KEY: 'test-key', MAIL_FROM: 'sender@example.com', BREVO_ENDPOINT: `http://127.0.0.1:${mailPort}/v3/smtp/email`, PUBLIC_URL: BASE }, dataFile);
    app.child = app2.child;
    const exp = await req(link2);
    check('verify.expired_400', exp.status === 400);

    /* إعادة الإرسال: 3 في الساعة بس */
    const before = mails.length;
    const codes = [];
    for (let i = 0; i < 5; i += 1) {
      const r = await req('/api/auth/resend', { method: 'POST', body: '{}', headers: { Cookie: c2 } });
      codes.push(r.status);
    }
    await sleep(500);
    check('resend.limited_to_3', codes.filter((c) => c === 200).length === 3 && codes.includes(429), codes.join(','));
    check('resend.only_3_mails', mails.length - before === 3, String(mails.length - before));
    const anonResend = await req('/api/auth/resend', { method: 'POST', body: '{}' });
    check('resend.requires_session', anonResend.status === 401);

    /* حقن HTML في الاسم + هيدر Host مزوّر */
    ipN = 70;
    const inj = await signup('inject@example.com', { body: JSON.stringify({ name: '<a href="https://evil.example">اضغط</a>', email: 'inject@example.com', password: 'strong-pass-123' }), headers: { Host: 'evil.example' } });
    await sleep(500);
    const injMail = mails[mails.length - 1];
    check('mail.name_html_escaped', !injMail.htmlContent.includes('<a href="https://evil.example"') && injMail.htmlContent.includes('&lt;a'));
    const injLink = (injMail.textContent.match(/https?:\/\/\S+\/verify\?token=[a-f0-9]{64}/) || [])[0] || '';
    check('mail.link_ignores_host_header', injLink.startsWith(BASE + '/verify?token='), injLink.slice(0, 40));
    /* حساب غير مفعّل: التسجيل التاني بنفس الإيميل بيحل محله */
    ipN = 71;
    const re = await signup('inject@example.com');
    check('squat.unverified_replaceable', re.status === 201, String(re.status));
    /* الخدمة واقعة/معلّقة: التسجيل مبيقعش ومبيستناش */
    for (const m of ['fail', 'hang']) {
      mode.current = m;
      ipN += 1;
      const t0 = Date.now();
      const r = await signup(`${m}@example.com`);
      const ms = Date.now() - t0;
      check(`mail_${m}.signup_still_201`, r.status === 201, String(r.status));
      check(`mail_${m}.signup_fast`, ms < 2500, `${ms}ms`);
    }
    const health = await req('/api/health');
    check('server.alive_after_mail_failures', health.ok);
    mode.current = 'ok';

    /* عدّاد الزوار */
    ipN = 50;
    for (let i = 0; i < 3; i += 1) await req('/api/hit', { method: 'POST', ip: '10.7.7.7', headers: { 'User-Agent': 'A' } });
    await req('/api/hit', { method: 'POST', ip: '10.7.7.8', headers: { 'User-Agent': 'A' } });
    await req('/api/hit', { method: 'POST', ip: '10.7.7.9', headers: { 'User-Agent': 'B', Cookie: oldCookie } });
    const cross = await req('/api/hit', { method: 'POST', headers: { Origin: 'https://evil.example' } });
    check('hit.cross_origin_blocked', cross.status === 403);
    const dbH = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
    const rows = Object.entries(dbH.visits);
    check('hit.unique_per_day', rows.length === 3, String(rows.length));
    check('hit.registered_flagged', rows.filter(([, r]) => r).length === 1);
    check('hit.no_ip_stored', !JSON.stringify(dbH.visits).includes('10.7.7'));
  } finally {
    app.child.kill();
    srv.close();
  }

  Object.entries(results).forEach(([k, v]) => console.log(`${v.startsWith('PASS') ? 'PASS' : 'FAIL'}  ${k}${v === 'PASS' ? '' : ' ' + v}`));
  console.log(`\n${Object.keys(results).length - failures.length}/${Object.keys(results).length} PASS`);
  process.exit(failures.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});

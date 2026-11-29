'use strict';

/**
 * سكرين شوتس للمراجعة البصرية: شاشة الدخول، التطبيق (ديسكتوب/لابتوب/موبايل)، والوضع الليلي.
 * الاستخدام: node scripts/screenshots.js [BASE_URL]
 */

const path = require('path');
const fs = require('fs');
const puppeteer = require('puppeteer-core');
const { buildState, ensureUser, seedPlan } = require('./demo-data');

const BASE = process.argv[2] || process.env.BASE || 'http://localhost:4173';
const OUT = process.env.OUT_DIR || '/downloads/shots-qawem';
const EMAIL = process.env.DEMO_EMAIL || 'demo@qawem.demo';
const PASSWORD = process.env.DEMO_PASSWORD || 'qawem12345';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });

  const { cookie } = await ensureUser(BASE, { name: 'تجريبي', email: EMAIL, password: PASSWORD });
  await seedPlan(BASE, cookie, buildState());
  const [cookieName, cookieValue] = cookie.split('=');

  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none', '--lang=ar', '--force-color-profile=srgb'],
  });

  async function newPage(viewport, { auth = false, dark = false } = {}) {
    const page = await browser.newPage();
    await page.setViewport(viewport);
    if (!auth) {
      await page.setCookie({ name: cookieName, value: cookieValue, url: BASE, httpOnly: true });
    }
    const theme = dark ? 'dark' : 'light';
    await page.evaluateOnNewDocument((value) => {
      try {
        localStorage.setItem('qawem:theme', value);
      } catch (_) {}
    }, theme);
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('body[data-ready="true"]', { timeout: 15000 });
    await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 4000))]));
    await sleep(400);
    return page;
  }

  const shot = (page, name) => page.screenshot({ path: path.join(OUT, `${name}.png`) });

  const scrollTo = async (page, id, offset) => {
    await page.evaluate(
      (elementId, off) => {
        const el = document.getElementById(elementId);
        const top = el.getBoundingClientRect().top + window.scrollY - off;
        window.scrollTo({ top, behavior: 'instant' });
      },
      id,
      offset
    );
    await sleep(300);
  };

  // ---------- شاشة الدخول ----------
  const authDesktop = await newPage({ width: 1440, height: 900, deviceScaleFactor: 2 }, { auth: true });
  await shot(authDesktop, 'auth-desktop');
  await authDesktop.close();

  const authPhone = await newPage(
    { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
    { auth: true }
  );
  await shot(authPhone, 'auth-phone');
  await authPhone.close();

  // ---------- ديسكتوب ----------
  const desktop = await newPage({ width: 1440, height: 900, deviceScaleFactor: 2 });
  await shot(desktop, 'desktop-top');
  await desktop.screenshot({ path: path.join(OUT, 'desktop-full.png'), fullPage: true });
  await desktop.close();

  // ---------- ديسكتوب ليلي ----------
  const desktopDark = await newPage({ width: 1440, height: 900, deviceScaleFactor: 2 }, { dark: true });
  await shot(desktopDark, 'desktop-dark');
  await desktopDark.close();

  // ---------- لابتوب ----------
  const laptop = await newPage({ width: 1024, height: 800, deviceScaleFactor: 2 });
  await shot(laptop, 'laptop-top');
  await laptop.close();

  // ---------- موبايل ----------
  const phone = await newPage({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await shot(phone, 'phone-top');
  await scrollTo(phone, 'planner', 72);
  await shot(phone, 'phone-planner');
  await scrollTo(phone, 'suggestions', 76);
  await shot(phone, 'phone-suggestions');
  await scrollTo(phone, 'templates', 76);
  await shot(phone, 'phone-templates');
  await phone.close();

  // ---------- موبايل ليلي ----------
  const phoneDark = await newPage(
    { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
    { dark: true }
  );
  await shot(phoneDark, 'phone-dark');
  await scrollTo(phoneDark, 'planner', 72);
  await shot(phoneDark, 'phone-dark-planner');
  await phoneDark.close();

  await browser.close();
  console.log(
    fs
      .readdirSync(OUT)
      .filter((f) => f.endsWith('.png'))
      .map((f) => `${f} ${(fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0)}KB`)
      .join('\n')
  );
})().catch((err) => {
  console.error(err);
  process.exit(1);
});

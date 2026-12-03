'use strict';

/* سكرين شوتس لميزات بيكاليكا: سطر عن يومك، شاشة الإحصائيات، وصورة الأسبوع المُصدَّرة. */

const path = require('path');
const fs = require('fs');
const puppeteer = require('puppeteer-core');
const { ensureUser, seedPlan } = require('./demo-data');

const BASE = process.argv[2] || process.env.BASE || 'http://localhost:4173';
const OUT = process.env.OUT_DIR || '/downloads/shots-qawem-picalica';
const EMAIL = process.env.DEMO_EMAIL || 'features@qawem.demo';
const PASSWORD = process.env.DEMO_PASSWORD || 'qawem12345';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d, n) => {
  const c = new Date(d.getTime());
  c.setDate(c.getDate() + n);
  return c;
};
const weekStartOf = (d) => addDays(d, -((d.getDay() + 1) % 7));

const HABITS = ['أذكار الصباح', 'مياه 8 أكواب', 'الصلاوات الخمس في وقتها', 'إنجليزي 10 دقايق', 'أذكار المساء'];

function makeDay(allDone, extra) {
  const tasks = HABITS.map((title, i) => ({
    id: `h${i}${Math.random().toString(36).slice(2, 6)}`,
    title,
    time: '',
    tag: 'habit',
    done: allDone,
  }));
  (extra || []).forEach((item, i) => {
    tasks.push({
      id: `x${i}${Math.random().toString(36).slice(2, 6)}`,
      title: item.title,
      time: item.time || '',
      tag: item.tag || 'work',
      done: !!item.done,
    });
  });
  return tasks;
}

function buildState() {
  const thisWeek = weekStartOf(new Date());
  const prevWeek = addDays(thisWeek, -7);
  const prevDays = {};
  for (let i = 0; i < 7; i += 1) {
    const key = iso(addDays(prevWeek, i));
    // السبت للخميس كاملين، الجمعة ناقصة
    prevDays[key] = makeDay(i < 6, i === 2 ? [{ title: 'مذاكرة شبكات', tag: 'study', done: true }] : []);
  }
  const days = {};
  for (let i = 0; i < 7; i += 1) {
    const key = iso(addDays(thisWeek, i));
    const isPast = addDays(thisWeek, i) < new Date() && key !== iso(new Date());
    if (isPast) {
      days[key] = makeDay(i < 5, i === 1 ? [{ title: 'فريلانس: تسليم التصميم', tag: 'work', done: true }] : []);
    } else if (key === iso(new Date())) {
      days[key] = makeDay(false, [
        { title: 'كورس جافاسكريبت ساعة', tag: 'study', done: true },
        { title: 'محتوى: بوست قويم', tag: 'work', done: false },
      ]);
      days[key][0].done = true;
      days[key][1].done = true;
    } else {
      days[key] = makeDay(false, []);
    }
  }
  const dayNotes = {};
  dayNotes[iso(new Date())] = 'يوم تقيل بس خلصت المهم';
  dayNotes[iso(addDays(new Date(), -1))] = 'أحسن يوم الأسبوع';
  return {
    version: 2,
    weeks: {
      [iso(prevWeek)]: { days: prevDays, notes: '', dayNotes: {} },
      [iso(thisWeek)]: {
        days,
        notes: 'أخلّص المهام التقيلة بدري الأسبوع ده.',
        dayNotes,
      },
    },
  };
}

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

  async function newPage(viewport, { dark = false } = {}) {
    const page = await browser.newPage();
    await page.setViewport(viewport);
    await page.setCookie({ name: cookieName, value: cookieValue, url: BASE, httpOnly: true });
    await page.evaluateOnNewDocument((value) => {
      try {
        localStorage.setItem('qawem:theme', value);
      } catch (_) {}
    }, dark ? 'dark' : 'light');
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('body[data-ready="true"]', { timeout: 15000 });
    await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 4000))]));
    await sleep(500);
    return page;
  }

  /* 1) لابتوب فاتح: كارت اليوم فيه سطر عن يومك + زرارين التوب بار */
  let page = await newPage({ width: 1440, height: 900 });
  await page.screenshot({ path: path.join(OUT, 'daynote-laptop-light.png') });

  /* 2) موبايل فاتح: نفس الكارت */
  page = await newPage({ width: 390, height: 844 });
  await page.screenshot({ path: path.join(OUT, 'daynote-phone-light.png') });

  /* 3) شاشة الإحصائيات — لابتوب فاتح */
  page = await newPage({ width: 1440, height: 900 });
  await page.click('#statsBtn');
  await sleep(400);
  await page.screenshot({ path: path.join(OUT, 'stats-laptop-light.png') });

  /* 4) شاشة الإحصائيات — موبايل داكن */
  page = await newPage({ width: 390, height: 844 }, { dark: true });
  await page.click('#statsBtn');
  await sleep(400);
  await page.screenshot({ path: path.join(OUT, 'stats-phone-dark.png') });

  /* 5) صورة الأسبوع المُصدَّرة — فاتح وداكن */
  for (const dark of [false, true]) {
    page = await newPage({ width: 1440, height: 900 }, { dark });
    const client = await page.createCDPSession();
    await client.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: OUT });
    await page.click('#exportWeekBtn');
    await sleep(1500);
    await page.close();
    const downloaded = fs.readdirSync(OUT).find((f) => f.startsWith('qawem-week-'));
    if (downloaded) fs.renameSync(path.join(OUT, downloaded), path.join(OUT, `export-${dark ? 'dark' : 'light'}.png`));
  }

  await browser.close();
  console.log('DONE', OUT);
})().catch((err) => {
  console.error('FAILED', err);
  process.exit(1);
});

const puppeteer = require('puppeteer-core');
const BASE = 'http://localhost:4173';
const { ensureUser, seedPlan, buildState } = require('./demo-data');

(async () => {
  const { cookie } = await ensureUser(BASE, { name: 'هادي', email: 'hady@qawem.demo', password: 'qawem12345' });
  await seedPlan(BASE, cookie, buildState());
  const [cn, cv] = cookie.split('=');
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
  const p = await b.newPage();
  const errors = [];
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await p.setViewport({ width: 1440, height: 950, deviceScaleFactor: 1 });
  await p.setCookie({ name: cn, value: cv, url: BASE, httpOnly: true });
  await p.evaluateOnNewDocument(() => { try { localStorage.setItem('qawem:theme', 'light'); } catch (e) {} });
  await p.goto(BASE, { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('body[data-ready="true"]');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  const out = {};
  out.routines = await p.$$eval('.routine-btn', (n) => n.length);
  out.quickChips = await p.$$eval('.quick-chip', (n) => n.length);
  out.smartGroup = await p.$$eval('.sug-group.is-smart .chip', (n) => n.length);

  out.before = await p.$eval('.day-card.is-active .day-count', (n) => n.textContent);
  await p.click('.day-card.is-active .quick-chip');
  await wait(350);
  out.afterChip = await p.$eval('.day-card.is-active .day-count', (n) => n.textContent);

  await p.click('#tabRoutines');
  await wait(150);
  await p.click('.routine-btn');
  await wait(350);
  out.afterRoutine = await p.$eval('.day-card.is-active .day-count', (n) => n.textContent);

  await p.click('.day-card.is-active .task [data-action="subs"]');
  await wait(300);
  out.subsOpen = await p.$$eval('.day-card.is-active .subs', (n) => n.length);
  await p.type('.day-card.is-active .sub-form input', 'خطوة تجريبية');
  await p.keyboard.press('Enter');
  await wait(300);
  out.subBadge = await p.$$eval('.day-card.is-active .sub-badge', (n) => n.map((x) => x.textContent));

  await p.click('.day-card.is-active .task [data-action="focus"]');
  await wait(300);
  out.focusOpen = await p.$eval('#focus', (n) => !n.hidden);
  out.focusTitle = await p.$eval('#focusTitle', (n) => n.textContent);
  await p.click('#focusStart');
  await wait(1300);
  out.timer = await p.$eval('#focusTimer', (n) => n.textContent);
  await p.screenshot({ path: '/downloads/shots-qawem/v2-focus.png' });
  await p.click('#focusClose');
  await wait(250);

  await p.click('#reviewToggle');
  await wait(300);
  out.reviewOpen = await p.$eval('#reviewBody', (n) => !n.hidden);
  out.reviewBlocks = await p.$$eval('.rev-hero, .rev-row', (n) => n.length);
  await p.click('#reviewToggle');
  await wait(1600); // يستنى التوست يختفي عشان ميغطيش على مكان الإفلات
  await p.evaluate(() => window.scrollTo(0, 0));
  await wait(250);

  const info = await p.evaluate(() => {
    const card = document.querySelector('.day-card.is-active');
    const li = card.querySelector('.task');
    const handle = li.querySelector('[data-action="drag"]');
    const box = handle.getBoundingClientRect();
    const nextCard = document.querySelectorAll('.day-card')[1];
    const target = nextCard.querySelector('.tasks').getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, tx: target.x + 40, ty: target.y + 20, nextDay: nextCard.dataset.day, id: li.dataset.id };
  });
  await p.mouse.move(info.x, info.y);
  await p.mouse.down();
  await p.mouse.move(info.x + 20, info.y + 12, { steps: 4 });
  await p.mouse.move(info.tx, info.ty, { steps: 8 });
  await wait(120);
  await p.mouse.up();
  await wait(1200);
  out.dragMoved = await p.evaluate((i) => {
    // الدوم بيتحدث فور الإفلات؛ الكاش المحلي بيتأخر بسبب الديباونس
    const targetCard = Array.from(document.querySelectorAll('.day-card')).find((c) => c.dataset.day === i.nextDay);
    const inDom = targetCard && Array.from(targetCard.querySelectorAll('.task')).some((t) => t.dataset.id === i.id);
    if (inDom) return true;
    const key = Object.keys(localStorage).find((k) => k.startsWith('qawem:plan'));
    const week = JSON.parse(localStorage.getItem(key) || '{}');
    const k = Object.keys(week.weeks || {})[0];
    const days = week.weeks[k].days;
    return Boolean(days[i.nextDay] && days[i.nextDay].some((t) => t.id === i.id));
  }, info);

  out.errors = errors.slice(0, 5);
  console.log(JSON.stringify(out, null, 1));
  await p.screenshot({ path: '/downloads/shots-qawem/v2-desktop.png' });
  await b.close();
})();

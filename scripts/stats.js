'use strict';

/** إحصائيات الزوار مقابل المسجلين (قراءة فقط): DATABASE_URL=... node scripts/stats.js [أيام] */
const { createStore } = require('../lib/store');

(async () => {
  const store = createStore();
  await store.init();
  const rows = await store.visitStats(Number(process.argv[2]) || 14);
  console.log('اليوم        زوار   مسجلين-دخلوا');
  rows.forEach((r) => console.log(`${r.day}  ${String(r.visitors).padStart(5)}  ${String(r.registered).padStart(6)}`));
  if (!rows.length) console.log('لسه مفيش زيارات متسجلة.');
  process.exit(0);
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});

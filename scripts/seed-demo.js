'use strict';

/**
 * ينشئ مستخدم تجريبي ويحطله أسبوع كامل (جدول هادي).
 * الاستخدام: node scripts/seed-demo.js   [BASE_URL]
 */

const { buildState, ensureUser, seedPlan } = require('./demo-data');

if (process.env.NODE_ENV === 'production') {
  console.error('seed-demo للتطوير المحلي فقط — ممنوع تشغيله في production.');
  process.exit(1);
}

const BASE = process.argv[2] || process.env.BASE || 'http://localhost:4173';
const EMAIL = process.env.DEMO_EMAIL || 'demo@qawem.demo';
const PASSWORD = process.env.DEMO_PASSWORD || 'qawem12345';

(async () => {
  const { cookie, user } = await ensureUser(BASE, { name: 'تجريبي', email: EMAIL, password: PASSWORD });
  await seedPlan(BASE, cookie, buildState());
  console.log(`demo user: ${user.name} <${user.email}> (${user.id})`);
  console.log(`password: ${PASSWORD}`);
  console.log(`cookie: ${cookie}`);
})().catch((err) => {
  console.error('FAILED', err.message);
  process.exit(1);
});

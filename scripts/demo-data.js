'use strict';

/** بيانات الأسبوع التجريبي (نفس جدول هادي) + إنشاء مستخدم تجريبي عبر الـ API. */

const WEEK_START = '2026-11-28';

const habit = (title) => ({ title, tag: 'habit' });
const study = (title, time) => ({ title, tag: 'study', time });
const work = (title, time) => ({ title, tag: 'work', time });

const habits = [
  habit('مياه 8 أكواب'),
  habit('الصلاوات الخمس في وقتها'),
  habit('إنجليزي 10 دقايق'),
  habit('قراءة 10 دقايق'),
];

const normal = [
  habit('صحى وفطار'),
  study('مذاكرة كلية', '9:30 – 11:00'),
  study('كورس', '11:00 – 12:45'),
  habit('صلاة وغدا'),
  study('مذاكرة كلية', '1:45 – 3:15'),
  work('فريلانس', '3:15 – 4:00'),
  work('محتوى', '4:00 – 5:00'),
  study('حفظ وجه أول', '5:20 – 6:30'),
  habit('عشا'),
  study('كورس', '7:30 – 9:00'),
  study('حفظ وجه تاني', '9:00 – 9:45'),
  habit('مراجعة الحفظ', '9:45 – 10:15'),
];

const kuttab = [
  study('مذاكرة كلية', '9:30 – 11:00'),
  study('كورس', '11:00 – 12:45'),
  habit('صلاة وغدا'),
  study('مذاكرة كلية', '1:45 – 3:15'),
  work('فريلانس', '3:15 – 4:00'),
  work('محتوى', '4:00 – 5:00'),
  habit('حفظ الوجهين', '5:20 – 6:30'),
  habit('الكتّاب', 'بعد العشاء – 9:00'),
  habit('رجوع وعشا'),
  study('كورس', '9:30 – 10:30'),
];

const monday = [
  habit('صحى وفطار وتجهيز'),
  study('المشوار والكورس', '9:30 – 6:30'),
  habit('رجوع وعشا'),
  study('تفريغ الكورس', '7:15 – 8:15'),
  work('فريلانس', '8:15 – 9:00'),
  habit('حفظ وجه واحد', '9:00 – 9:45'),
  study('مذاكرة كلية', '10:05 – 11:05'),
];

const thursday = [
  habit('صحى وفطار'),
  study('كورس أونلاين', '9:30 – 12:00'),
  study('مذاكرة كلية', '12:15 – 1:45'),
  habit('صلاة وغدا'),
  study('مذاكرة كلية', '2:45 – 4:15'),
  work('فريلانس', '4:15 – 5:00'),
  work('محتوى', '5:00 – 6:00'),
  study('كورس — تفريغ وواجب', '6:20 – 7:30'),
  habit('حفظ وجه أول', '8:30 – 9:15'),
  habit('حفظ وجه تاني', '9:15 – 10:00'),
];

const friday = [
  habit('صحى وفطار'),
  study('مراجعة حفظ قديم', '9:30 – 11:00'),
  study('مذاكرة كلية', '11:00 – 1:00'),
  habit('صلاة وغدا'),
  study('مذاكرة كلية', '2:00 – 3:30'),
  work('محتوى — الفيديو التالت', '4:00 – 5:30'),
  work('فريلانس', '5:30 – 6:15'),
  habit('عشا'),
  habit('مراجعة الأسبوع', '8:00 – 8:30'),
];

function isoAdd(iso, days) {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d + days);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}

const plan = {
  [WEEK_START]: kuttab,
  [isoAdd(WEEK_START, 1)]: normal,
  [isoAdd(WEEK_START, 2)]: monday,
  [isoAdd(WEEK_START, 3)]: normal,
  [isoAdd(WEEK_START, 4)]: kuttab,
  [isoAdd(WEEK_START, 5)]: thursday,
  [isoAdd(WEEK_START, 6)]: friday,
};

const doneOnSaturday = new Set([
  'مياه 8 أكواب',
  'الصلاوات الخمس في وقتها',
  'مذاكرة كلية',
  'كورس',
  'فريلانس',
  'محتوى',
  'حفظ الوجهين',
]);

function buildState() {
  const days = {};
  let n = 0;
  Object.entries(plan).forEach(([key, items]) => {
    const merged = [...habits, ...items];
    const seen = new Set();
    const unique = merged.filter((item) => {
      const sig = `${item.title}|${item.time || ''}`;
      if (seen.has(sig)) return false;
      seen.add(sig);
      return true;
    });
    days[key] = unique.map((item) => ({
      id: `t${(n += 1).toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      title: item.title,
      time: item.time || '',
      tag: item.tag || '',
      done: key === WEEK_START ? doneOnSaturday.has(item.title) : false,
    }));
  });
  return {
    version: 1,
    weeks: {
      [WEEK_START]: {
        days,
        notes:
          'أراجع خطة الكورس قبل الخميس، وأبعت عروض مستقل بدري. العملي والشفوي الأسبوع الجاي.',
      },
    },
  };
}

async function ensureUser(base, { name, email, password }) {
  const post = async (path, body) =>
    fetch(base + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

  let res = await post('/api/auth/signup', { name, email, password });
  if (res.status === 409) res = await post('/api/auth/login', { email, password });
  if (!res.ok) throw new Error(`auth failed ${res.status}`);

  const cookies = res.headers.getSetCookie ? res.headers.getSetCookie() : [];
  const raw = cookies.find((c) => c.startsWith('qawem_sid='));
  if (!raw) throw new Error('no session cookie');
  const cookie = raw.split(';')[0];
  const data = await res.json();
  return { cookie, user: data.user };
}

async function seedPlan(base, cookie, state) {
  const res = await fetch(base + '/api/state', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ state }),
  });
  if (!res.ok) throw new Error(`seed failed ${res.status}`);
  return res.json();
}

module.exports = { WEEK_START, buildState, ensureUser, seedPlan };

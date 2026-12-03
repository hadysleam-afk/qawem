/* قاوم — منطق الواجهة (بدون أي مكتبات) */
(() => {
  'use strict';

  /* ============================ بيانات ثابتة ============================ */

  const DAY_NAMES = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربع', 'الخميس', 'الجمعة'];
  const MONTHS = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
  ];

  const TAGS = {
    habit: { label: 'ثابت', cls: 'tag-habit' },
    study: { label: 'دراسة', cls: 'tag-study' },
    work: { label: 'شغل', cls: 'tag-work' },
  };

  const ICONS = {
    water: '<path d="M12 3.2s6 6.5 6 10.4a6 6 0 0 1-12 0C6 9.7 12 3.2 12 3.2Z"/>',
    star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.8-5.3-3-5.3 3 1.1-5.8L3.5 9.7l5.9-.8z"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.6 12h16.8M12 3.5c2.4 2.6 2.4 14.4 0 17M12 3.5c-2.4 2.6-2.4 14.4 0 17"/>',
    book: '<path d="M12 7.2C10.2 5.6 8.4 5.2 5 5.2v12c3.4 0 5.2.4 7 2 1.8-1.6 3.6-2 7-2v-12c-3.4 0-5.2.4-7 2Z"/><path d="M12 7.2v12"/>',
    food: '<path d="M7 3.5v7a2 2 0 0 0 4 0v-7M9 10.5v10M15.5 3.5c1.4 1 2 2.4 2 4s-.6 3-2 4v9"/>',
    sport: '<path d="M3 12h3.5l2.5-6 4 12 2.5-6H21"/>',
    moon: '<path d="M21 13.2A8.6 8.6 0 1 1 10.8 3a6.6 6.6 0 0 0 10.2 10.2Z"/>',
    cap: '<path d="M2.6 9.6 12 5l9.4 4.6L12 14.2z"/><path d="M6.5 11.7V16c0 1.6 2.5 2.9 5.5 2.9s5.5-1.3 5.5-2.9v-4.3"/>',
    laptop: '<rect x="4" y="5.5" width="16" height="10.5" rx="2"/><path d="M2.5 19.5h19"/>',
    bookmark: '<path d="M7 4h10v16.5l-5-3.6-5 3.6z"/>',
    clipboard: '<rect x="6" y="4.5" width="12" height="16" rx="2"/><path d="M9.5 3.2h5v3h-5z"/><path d="M9.2 12.2l2 2 3.6-3.6"/>',
    briefcase: '<rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5"/><path d="M3.5 12.6h17"/>',
    mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.6 7 12 13l8.4-6"/>',
    video: '<rect x="3" y="6.5" width="12" height="11" rx="2"/><path d="M15 11.2l6-3.4v8.4l-6-3.4"/>',
    upload: '<path d="M12 20V6.5M12 6.5l-4.5 4.5M12 6.5l4.5 4.5"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3.2v3.4M16 3.2v3.4"/>',
    bus: '<rect x="4" y="4.5" width="16" height="12" rx="2.5"/><path d="M4 11h16M7.5 16.5v2.2M16.5 16.5v2.2"/>',
  };

  function icon(name, cls) {
    const body = ICONS[name] || ICONS.star;
    return `<svg class="${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  }

  const SUGGESTIONS = [
    {
      group: 'ثوابت يومية',
      items: [
        { title: 'أذكار الصباح', tag: 'habit', icon: 'star' },
        { title: 'مياه 8 أكواب', tag: 'habit', icon: 'water' },
        { title: 'الصلاوات الخمس في وقتها', tag: 'habit', icon: 'star' },
        { title: 'أذكار المساء', tag: 'habit', icon: 'star' },
        { title: 'إنجليزي 10 دقايق', tag: 'habit', icon: 'globe' },
        { title: 'قراءة 10 دقايق', tag: 'habit', icon: 'book' },
        { title: 'فطار صحي', tag: 'habit', icon: 'food' },
        { title: 'رياضة 20 دقيقة', tag: 'habit', icon: 'sport' },
        { title: 'نوم 8 ساعات', tag: 'habit', icon: 'moon' },
      ],
    },
    {
      group: 'دراسة',
      items: [
        { title: 'مذاكرة كلية', tag: 'study', icon: 'cap' },
        { title: 'كورس', tag: 'study', icon: 'laptop' },
        { title: 'مراجعة حفظ', tag: 'study', icon: 'bookmark' },
        { title: 'حل امتحانات', tag: 'study', icon: 'clipboard' },
      ],
    },
    {
      group: 'شغل ومحتوى',
      items: [
        { title: 'فريلانس', tag: 'work', icon: 'briefcase' },
        { title: 'متابعة عملاء', tag: 'work', icon: 'mail' },
        { title: 'تسجيل محتوى', tag: 'work', icon: 'video' },
        { title: 'نشر فيديو', tag: 'work', icon: 'upload' },
      ],
    },
  ];


  const THEME_KEY = 'qawem:theme';
  const UI_KEY = 'qawem:ui:v1';
  const CACHE_PREFIX = 'qawem:plan:v1';
  const USER_KEY = 'qawem:user:v1';

  function planCacheKey() {
    const uid = app.user && app.user.id ? String(app.user.id) : 'anon';
    return `${CACHE_PREFIX}:${uid}`;
  }

  // يمسح أي بيانات خطة أو مستخدم متخزنة على الجهاز (مهم للأجهزة المشتركة).
  function clearLocalPlan() {
    try {
      const doomed = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const key = localStorage.key(i);
        if (
          key &&
          (key === CACHE_PREFIX || key.indexOf(CACHE_PREFIX + ':') === 0 || key === USER_KEY || key === UI_KEY)
        ) {
          doomed.push(key);
        }
      }
      doomed.forEach((key) => localStorage.removeItem(key));
    } catch (_) {}
  }

  const AUTH_ERRORS = {
    invalid_credentials: 'الإيميل أو الباسورد مش مظبوطين.',
    email_taken: 'الإيميل ده معمول بيه حساب قبل كده. جرّب تدخل.',
    email_unverified: 'فعّل إيميلك الأول.',
    invalid_email: 'اكتب إيميل صحيح بالشكل ده: name@example.com',
    weak_password: 'الباسورد لازم 8 حروف على الأقل.',
    too_many_requests: 'محاولات كتير. استنى شوية وجرّب تاني.',
    server_error: 'حصلت مشكلة عندنا. جرّب تاني بعد شوية.',
    offline: 'مفيش اتصال. اتأكد من النت وجرّب تاني.',
    bad_json: 'حصلت مشكلة في الطلب. جرّب تاني.',
  };

  /* ============================ أدوات ============================ */

  const $ = (sel, root = document) => root.querySelector(sel);
  const iso = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  const parse = (key) => {
    const [y, m, d] = key.split('-').map(Number);
    return new Date(y, m - 1, d);
  };
  const addDays = (d, n) => {
    const copy = new Date(d.getTime());
    copy.setDate(copy.getDate() + n);
    return copy;
  };
  const weekStartOf = (d) => addDays(d, -((d.getDay() + 1) % 7));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const dayIndex = (key) => (parse(key).getDay() + 1) % 7;
  const todayKey = () => iso(new Date());

  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };

  /* ============================ الحالة ============================ */

  const app = {
    user: null,
    data: { version: 2, weeks: {} },
    week: iso(weekStartOf(new Date())),
    selected: todayKey(),
    mode: 'login',
    busy: false,
    saveTimer: null,
    toastTimer: null,
    undo: null,
  };

  const weekKeys = (key) => {
    const start = parse(key);
    return Array.from({ length: 7 }, (_, i) => iso(addDays(start, i)));
  };

  function emptyWeek(key) {
    const start = parse(key);
    const days = {};
    for (let i = 0; i < 7; i += 1) days[iso(addDays(start, i))] = [];
    return { days, notes: '' };
  }

  function getWeek(key) {
    if (!app.data.weeks) app.data.weeks = {};
    if (!app.data.weeks[key]) app.data.weeks[key] = emptyWeek(key);
    const week = app.data.weeks[key];
    if (!week.days) week.days = {};
    for (let i = 0; i < 7; i += 1) {
      const k = iso(addDays(parse(key), i));
      if (!Array.isArray(week.days[k])) week.days[k] = [];
    }
    if (typeof week.notes !== 'string') week.notes = '';
    if (!week.dayNotes || typeof week.dayNotes !== 'object' || Array.isArray(week.dayNotes)) week.dayNotes = {};
    return week;
  }

  function seedWeek() {
    const week = getWeek(app.week);
    const starters = [
      { title: 'أذكار الصباح', tag: 'habit' },
      { title: 'مياه 8 أكواب', tag: 'habit' },
      { title: 'الصلاوات الخمس في وقتها', tag: 'habit' },
      { title: 'إنجليزي 10 دقايق', tag: 'habit' },
      { title: 'أذكار المساء', tag: 'habit' },
    ];
    weekKeys(app.week).forEach((key) => {
      if (week.days[key].length) return;
      week.days[key] = starters.map((s) => ({
        id: uid(),
        title: s.title,
        time: '',
        tag: s.tag,
        done: false,
      }));
    });
  }

  /* ====================== محرّك الاقتراحات الذكية ====================== */


  const SMART = {
    morning: [
      { title: 'فطار صحي', tag: 'habit', icon: 'food' },
      { title: 'مياه 8 أكواب', tag: 'habit', icon: 'water' },
      { title: 'رياضة 20 دقيقة', tag: 'habit', icon: 'sport' },
      { title: 'أصعب مهمة الأول', tag: 'study', icon: 'cap' },
    ],
    noon: [
      { title: 'صلاة وغدا', tag: 'habit', icon: 'star' },
      { title: 'إنجليزي 10 دقايق', tag: 'habit', icon: 'globe' },
      { title: 'مذاكرة كلية', tag: 'study', icon: 'cap' },
      { title: 'كورس', tag: 'study', icon: 'laptop' },
    ],
    evening: [
      { title: 'فريلانس', tag: 'work', icon: 'briefcase' },
      { title: 'محتوى', tag: 'work', icon: 'video' },
      { title: 'مراجعة الحفظ', tag: 'habit', icon: 'bookmark' },
      { title: 'قراءة 10 دقايق', tag: 'habit', icon: 'book' },
    ],
    night: [
      { title: 'نوم 8 ساعات', tag: 'habit', icon: 'moon' },
      { title: 'مراجعة الحفظ', tag: 'habit', icon: 'bookmark' },
      { title: 'تجهيز بكرة', tag: 'habit', icon: 'calendar' },
      { title: 'قراءة 10 دقايق', tag: 'habit', icon: 'book' },
    ],
    friday: [
      { title: 'صلاة الجمعة', tag: 'habit', icon: 'star' },
      { title: 'غسيل وتنظيف', tag: 'habit', icon: 'clipboard' },
      { title: 'مراجعة الأسبوع', tag: 'habit', icon: 'calendar' },
      { title: 'وقت مع الأهل', tag: 'habit', icon: 'food' },
    ],
  };

  function daypartOf(hour) {
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'noon';
    if (hour >= 17 && hour < 21) return 'evening';
    return 'night';
  }

  function daypartLabel(part) {
    return { morning: 'الصبح', noon: 'الظهر', evening: 'بالليل بدري', night: 'قبل النوم' }[part] || 'دلوقتي';
  }

  // اقتراحات السياق: وقت اليوم + يوم الجمعة
  function smartSuggestions(dayKey) {
    const part = daypartOf(new Date().getHours());
    const isFriday = dayIndex(dayKey) === 6;
    const list = [];
    if (isFriday) SMART.friday.forEach((item) => list.push({ ...item, why: 'الجمعة' }));
    SMART[part].forEach((item) => {
      if (!list.some((x) => x.title === item.title)) list.push({ ...item, why: daypartLabel(part) });
    });
    return list;
  }

  // العادات المتكررة: بنحسب كل مهمة اتكتبت في أي أسبوع
  function habitList(limit) {
    const map = new Map();
    Object.keys(app.data.weeks || {}).forEach((weekKey) => {
      const week = app.data.weeks[weekKey];
      if (!week || !week.days) return;
      Object.keys(week.days).forEach((dayKey) => {
        (week.days[dayKey] || []).forEach((task) => {
          const title = String(task.title || '').trim();
          if (!title) return;
          const entry = map.get(title) || { title, tag: task.tag || '', count: 0, days: new Set() };
          entry.count += 1;
          entry.days.add(dayKey);
          if (task.tag) entry.tag = task.tag;
          map.set(title, entry);
        });
      });
    });
    return Array.from(map.values())
      .filter((entry) => entry.count >= 3)
      .sort((a, b) => b.count - a.count)
      .slice(0, limit || 8);
  }

  /* ====================== الوقت: تحميل اليوم والتعارض ====================== */

  const TIME_RANGE = /(\d{1,2}):(\d{2})\s*(?:[–\-—]|to|ل)\s*(\d{1,2}):(\d{2})/;

  function parseRange(text) {
    const raw = String(text || '');
    const m = raw.match(TIME_RANGE);
    if (m) {
      const start = Number(m[1]) * 60 + Number(m[2]);
      let end = Number(m[3]) * 60 + Number(m[4]);
      if (end <= start) end += 12 * 60;
      if (end - start > 18 * 60) end = start + 60;
      return { start, end };
    }
    if (/بعد العشاء/.test(raw)) {
      const late = raw.match(/(\d{1,2}):(\d{2})/);
      return { start: 20 * 60, end: late ? Number(late[1]) * 60 + Number(late[2]) : 21 * 60 };
    }
    return null;
  }

  function dayLoad(tasks) {
    const blocks = [];
    tasks.forEach((task) => {
      const range = parseRange(task.time);
      if (range) blocks.push({ id: task.id, title: task.title, ...range });
    });
    blocks.sort((a, b) => a.start - b.start);
    const overlaps = [];
    for (let i = 1; i < blocks.length; i += 1) {
      if (blocks[i].start < blocks[i - 1].end) overlaps.push([blocks[i - 1], blocks[i]]);
    }
    const minutes = blocks.reduce((sum, block) => sum + (block.end - block.start), 0);
    return { minutes, overlaps, blocks };
  }

  const fmtHours = (minutes) => {
    const hours = minutes / 60;
    const rounded = Math.round(hours * 10) / 10;
    return `${rounded} ساعة`;
  };

  /* ====================== بطاقات الاقتراحات على الموبايل ====================== */

  function chipStrip(dayKey) {
    const tasks = getWeek(app.week).days[dayKey] || [];
    const existing = new Set(tasks.map((t) => t.title));
    const items = smartSuggestions(dayKey)
      .filter((item) => !existing.has(item.title))
      .slice(0, 6);
    if (!items.length) return null;

    const strip = el('div', 'quick-strip');
    strip.setAttribute('aria-label', 'اقتراحات سريعة لليوم');
    items.forEach((item) => {
      const btn = el('button', 'quick-chip');
      btn.type = 'button';
      btn.dataset.quick = item.title;
      btn.dataset.tag = item.tag || '';
      const ico = el('span', 'quick-ico');
      ico.innerHTML = icon(item.icon || 'star');
      btn.append(ico, el('span', null, item.title));
      strip.append(btn);
    });
    const more = el('button', 'quick-chip is-more', 'كل الاقتراحات');
    more.type = 'button';
    more.dataset.action = 'more-suggestions';
    strip.append(more);
    return strip;
  }

  /* ====================== تحذيرات اليوم ====================== */

  function dayWarnings(dayKey) {
    const tasks = (getWeek(app.week).days[dayKey] || []).filter((t) => !t.done);
    const load = dayLoad(tasks);
    const notes = [];
    if (load.minutes > 12 * 60) {
      notes.push({
        kind: 'overload',
        text: `النهارده فيه ${fmtHours(load.minutes)} مجدولة. ده أكتر من طاقة يوم معقول — شيل حاجة أو رحّل مهمة.`,
      });
    }
    if (load.overlaps.length) {
      const [a, b] = load.overlaps[0];
      notes.push({
        kind: 'overlap',
        text: `فيه تعارض في الوقت بين «${a.title}» و«${b.title}».`,
      });
    }
    return notes;
  }

  function warningsNode(dayKey) {
    const notes = dayWarnings(dayKey);
    if (!notes.length) return null;
    const wrap = el('div', 'day-notes');
    wrap.setAttribute('role', 'status');
    notes.forEach((note) => {
      const row = el('p', `day-note is-${note.kind}`);
      const ico = el('span', 'note-ico');
      ico.innerHTML = icon(note.kind === 'overlap' ? 'calendar' : 'moon');
      row.append(ico, el('span', null, note.text));
      wrap.append(row);
    });
    return wrap;
  }

  /* ====================== ترحيل المهام ====================== */

  function rolloverNode(dayKey, tasks) {
    const pending = tasks.filter((t) => !t.done);
    if (!pending.length) return null;
    const week = weekKeys(app.week);
    const position = week.indexOf(dayKey);
    const isPast = dayKey < todayKey();
    const isToday = dayKey === todayKey();
    if (!isPast && !isToday) return null;
    if (position >= week.length - 1 && isToday) {
      // آخر يوم في الأسبوع: الترحيل للأسبوع الجاي مش مدعوم هنا
    }

    const box = el('div', 'rollover');
    box.append(
      el('p', 'rollover-text', `فاضل ${pending.length} مهمة لسه ما خلصتش. تحب تعمل إيه؟`)
    );
    const row = el('div', 'rollover-actions');

    if (position < week.length - 1) {
      const tomorrow = el('button', 'btn btn-ghost btn-sm', 'رحّلهم لبكرة');
      tomorrow.type = 'button';
      tomorrow.dataset.action = 'roll-tomorrow';
      row.append(tomorrow);

      const spread = el('button', 'btn btn-ghost btn-sm', 'وزّعهم على الأسبوع');
      spread.type = 'button';
      spread.dataset.action = 'roll-spread';
      row.append(spread);
    }

    const drop = el('button', 'btn btn-quiet btn-sm', 'شيلهم خلاص');
    drop.type = 'button';
    drop.dataset.action = 'roll-cancel';
    drop.title = 'امسح المهام اللي ما خلصتش من اليوم ده';
    row.append(drop);

    box.append(row);
    return box;
  }

  /* ====================== المهام الفرعية ====================== */

  function subProgress(task) {
    const subs = task.subs || [];
    if (!subs.length) return null;
    return { done: subs.filter((s) => s.done).length, total: subs.length };
  }

  function subsNode(task) {
    const wrap = el('div', 'subs');
    (task.subs || []).forEach((sub) => {
      const row = el('div', 'sub-row');
      const check = el('button', 'sub-check');
      check.type = 'button';
      check.dataset.action = 'sub-toggle';
      check.dataset.sub = sub.id;
      check.setAttribute('aria-pressed', sub.done ? 'true' : 'false');
      check.setAttribute('aria-label', sub.done ? 'شيل علامة الخطوة' : 'علّم الخطوة');
      check.innerHTML = ICON_CHECK;
      if (sub.done) check.classList.add('is-done');
      const title = el('span', 'sub-title', sub.title);
      if (sub.done) title.classList.add('is-done');
      const del = el('button', 'sub-del');
      del.type = 'button';
      del.dataset.action = 'sub-delete';
      del.dataset.sub = sub.id;
      del.setAttribute('aria-label', `امسح الخطوة ${sub.title}`);
      del.innerHTML = ICON_X;
      row.append(check, title, del);
      wrap.append(row);
    });

    const form = el('form', 'sub-form');
    const input = document.createElement('input');
    input.type = 'text';
    input.name = 'sub';
    input.placeholder = 'خطوة جديدة…';
    input.maxLength = 80;
    input.autocomplete = 'off';
    input.setAttribute('aria-label', 'خطوة فرعية جديدة');
    const add = el('button');
    add.type = 'submit';
    add.setAttribute('aria-label', 'أضف الخطوة');
    add.innerHTML = ICON_PLUS;
    form.append(input, add);
    wrap.append(form);
    return wrap;
  }

  /* ====================== المراجعة الأسبوعية ====================== */

  function weekReport(weekKey) {
    const week = app.data.weeks[weekKey];
    if (!week || !week.days) return null;
    const byDay = [];
    const byTag = { habit: 0, study: 0, work: 0 };
    let done = 0;
    let total = 0;
    Object.keys(week.days).forEach((dayKey) => {
      const tasks = week.days[dayKey] || [];
      const dayDone = tasks.filter((t) => t.done).length;
      done += dayDone;
      total += tasks.length;
      byDay.push({ dayKey, done: dayDone, total: tasks.length });
      tasks.forEach((task) => {
        const tag = byTag[task.tag] != null ? task.tag : 'habit';
        byTag[tag] += 1;
      });
    });
    const best = byDay.slice().sort((a, b) => b.done - a.done)[0];
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0, best, byTag, byDay };
  }

  /* ============================ الحفظ ============================ */

  function saveNow() {
    try {
      localStorage.setItem(planCacheKey(), JSON.stringify(app.data));
    } catch (_) {}
    fetch('/api/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: app.data }),
    }).catch(() => {
      if (!app.offlineNotified) {
        app.offlineNotified = true;
        showToast('مش قادر أحفظ على السيرفر دلوقتي. خطتك محفوظة على الجهاز.', false);
      }
    });
  }

  function scheduleSave() {
    clearTimeout(app.saveTimer);
    app.saveTimer = setTimeout(saveNow, 350);
  }

  async function api(path, options) {
    let res;
    try {
      res = await fetch(path, {
        credentials: 'same-origin',
        headers: options && options.body ? { 'Content-Type': 'application/json' } : undefined,
        ...options,
      });
    } catch (_) {
      throw Object.assign(new Error('offline'), { code: 'offline' });
    }
    let data = null;
    try {
      data = await res.json();
    } catch (_) {}
    if (!res.ok) {
      const code = (data && data.error) || 'server_error';
      throw Object.assign(new Error(code), { code, status: res.status });
    }
    return data;
  }

  /* عدّاد زوار بدون كوكيز ولا IP: مرة واحدة في الجلسة، والسيرفر بيخزن هوية مجهولة لليوم بس. */
  function countVisit() {
    try {
      if (sessionStorage.getItem('qawem_hit')) return;
      sessionStorage.setItem('qawem_hit', '1');
      fetch('/api/hit', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    } catch (_) {}
  }

  async function loadPlan() {
    try {
      const pending = app.statePrefetch || api('/api/state');
      app.statePrefetch = null;
      const data = await pending;
      if (data && data.state && data.state.weeks) {
        app.data = data.state;
      } else {
        app.data = { version: 2, weeks: {} };
        seedWeek();
        saveNow();
      }
      localStorage.setItem(planCacheKey(), JSON.stringify(app.data));
    } catch (err) {
      if (err.code === 'unauthorized') return showAuth();
      if (err.code === 'email_unverified') {
        if (app.user) app.user.verified = false;
        return showVerify();
      }
      let cached = null;
      try {
        cached = JSON.parse(localStorage.getItem(planCacheKey()) || 'null');
      } catch (_) {}
      if (cached && cached.weeks) app.data = cached;
      showToast('بنشتغل من النسخة المحفوظة على الجهاز لحد ما النت يرجع.', false);
    }
    if (!weekKeys(app.week).includes(app.selected)) {
      app.selected = weekKeys(app.week).includes(todayKey()) ? todayKey() : app.week;
    }
    getWeek(app.week);
    renderAll();
  }

  /* ============================ الرسم ============================ */

  const ICON_CHECK =
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ICON_X =
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  const ICON_PLUS =
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  const ICON_PLAY =
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 5.5l10 6.5-10 6.5z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>';
  const ICON_LIST =
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 7h3M5 12h3M5 17h3M11 7h8M11 12h8M11 17h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const ICON_DRAG =
    '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 7h.01M9 12h.01M9 17h.01M15 7h.01M15 12h.01M15 17h.01" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';

  function renderWeekLabel() {
    const start = parse(app.week);
    const end = addDays(start, 6);
    $('#weekLabel').textContent = `${DAY_NAMES[0]} ${start.getDate()} ${MONTHS[start.getMonth()]} – ${
      DAY_NAMES[6]
    } ${end.getDate()} ${MONTHS[end.getMonth()]}`;

    const diff = Math.round((start - parse(todayKey())) / 86400000);
    let sub;
    if (diff === 0) sub = 'الأسبوع الحالي';
    else if (diff > 0) sub = diff === 7 ? 'الأسبوع الجاي' : `بعد ${diff} يوم`;
    else sub = diff === -7 ? 'الأسبوع اللي فات' : `قبل ${Math.abs(diff)} يوم`;
    $('#weekSub').textContent = sub;
  }

  function weekStats(week) {
    let done = 0;
    let total = 0;
    Object.values(week.days).forEach((tasks) => {
      total += tasks.length;
      done += tasks.filter((t) => t.done).length;
    });
    return { done, total, left: total - done };
  }

  function renderHero() {
    const week = getWeek(app.week);
    const { done, total, left } = weekStats(week);
    const pct = total ? Math.round((done / total) * 100) : 0;

    $('#ringPercent').textContent = `${pct}%`;
    $('#ringValue').style.strokeDashoffset = String(326.7 * (1 - pct / 100));
    $('#statDone').textContent = String(done);
    $('#statLeft').textContent = String(left);
    const statTotal = $('#statTotal');
    if (statTotal) statTotal.textContent = String(total);

    const todayTasks = week.days[todayKey()] || [];
    $('#statToday').textContent = String(todayTasks.filter((t) => !t.done).length);

    $('#weekProgressText').textContent = `${done} من ${total}`;
    $('#weekProgressBar').style.width = `${pct}%`;
  }

  function renderTabs() {
    const tabs = $('#dayTabs');
    tabs.innerHTML = '';
    weekKeys(app.week).forEach((key) => {
      const d = parse(key);
      const tasks = getWeek(app.week).days[key];
      const btn = el('button', 'day-tab');
      btn.type = 'button';
      btn.dataset.day = key;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', key === app.selected ? 'true' : 'false');
      if (key === app.selected) btn.classList.add('is-active');
      if (tasks.some((t) => !t.done)) btn.classList.add('has-tasks');
      btn.append(el('span', null, DAY_NAMES[dayIndex(key)]));
      btn.append(el('small', null, `${d.getDate()} ${MONTHS[d.getMonth()]}`));
      btn.append(el('span', 'dot'));
      tabs.append(btn);
    });
  }

  function renderTargetSelect() {
    const select = $('#targetDay');
    select.innerHTML = '';
    weekKeys(app.week).forEach((key) => {
      const d = parse(key);
      const opt = document.createElement('option');
      opt.value = key;
      opt.textContent = `${DAY_NAMES[dayIndex(key)]} ${d.getDate()}`;
      select.append(opt);
    });
    select.value = app.selected;
  }

  /* ====================== السحب والإفلات ====================== */

  const dragState = { active: false, id: null, fromDay: null, ghost: null, line: null, targetDay: null, index: null };

  function moveTask(fromDay, taskId, toDay, index) {
    const week = getWeek(app.week);
    const from = week.days[fromDay] || [];
    const at = from.findIndex((t) => t.id === taskId);
    if (at < 0) return false;
    const [task] = from.splice(at, 1);
    const to = week.days[toDay] || (week.days[toDay] = []);
    let insertAt = index == null ? to.length : index;
    if (fromDay === toDay && at < insertAt) insertAt -= 1;
    insertAt = Math.max(0, Math.min(insertAt, to.length));
    to.splice(insertAt, 0, task);
    return true;
  }

  function dragTargetIndex(list, clientY, ignoreEl) {
    const items = Array.from(list.querySelectorAll(':scope > .task')).filter((node) => node !== ignoreEl);
    for (let i = 0; i < items.length; i += 1) {
      const box = items[i].getBoundingClientRect();
      if (clientY < box.top + box.height / 2) return i;
    }
    return items.length;
  }

  function startDrag(event, li) {
    if (event.button != null && event.button !== 0) return;
    event.preventDefault();
    const source = li;
    dragState.active = false;
    dragState.id = source.dataset.id;
    dragState.fromDay = source.dataset.day;
    const startX = event.clientX;
    const startY = event.clientY;
    let ghost = null;

    const cleanup = () => {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
      if (ghost) ghost.remove();
      if (dragState.line) dragState.line.remove();
      document.querySelectorAll('.day-card.is-drop').forEach((card) => card.classList.remove('is-drop'));
      source.classList.remove('is-dragging');
      document.body.classList.remove('is-dragging');
      try {
        const sel = window.getSelection();
        if (sel && sel.removeAllRanges) sel.removeAllRanges();
      } catch (_) {}
      dragState.line = null;
      dragState.ghost = null;
      dragState.active = false;
      dragState.targetDay = null;
      dragState.index = null;
    };

    const onMove = (moveEvent) => {
      if (moveEvent.cancelable) moveEvent.preventDefault();
      const dx = Math.abs(moveEvent.clientX - startX);
      const dy = Math.abs(moveEvent.clientY - startY);
      if (!dragState.active && dx + dy < 6) return;
      if (!dragState.active) {
        dragState.active = true;
        ghost = source.cloneNode(true);
        ghost.classList.add('drag-ghost');
        ghost.style.width = `${source.getBoundingClientRect().width}px`;
        document.body.append(ghost);
        dragState.ghost = ghost;
        dragState.line = el('li', 'drop-line');
        source.classList.add('is-dragging');
        document.body.classList.add('is-dragging');
      }
      ghost.style.transform = `translate(${moveEvent.clientX + 12}px, ${moveEvent.clientY - 18}px)`;

      const under = document.elementFromPoint(moveEvent.clientX, moveEvent.clientY);
      const card = under && under.closest('.day-card');
      document.querySelectorAll('.day-card.is-drop').forEach((node) => {
        if (node !== card) node.classList.remove('is-drop');
      });
      if (!card || card.classList.contains('notes-card')) return;
      card.classList.add('is-drop');
      const list = card.querySelector('.tasks');
      if (!list) return;
      dragState.targetDay = card.dataset.day;
      dragState.index = dragTargetIndex(list, moveEvent.clientY, source);
      const items = Array.from(list.querySelectorAll(':scope > .task')).filter((node) => node !== source);
      const ref = items[dragState.index] || null;
      list.insertBefore(dragState.line, ref);
    };

    const onUp = () => {
      const target = dragState.targetDay;
      const index = dragState.index;
      const moved = dragState.active;
      const fromDay = dragState.fromDay;
      const id = dragState.id;
      cleanup();
      if (!moved || !target) return;
      if (moveTask(fromDay, id, target, index)) {
        afterMutation();
        showToast(
          target === fromDay ? 'اتغيّر ترتيب المهمة' : `اتنقلت لـ ${DAY_NAMES[dayIndex(target)]}`,
          false
        );
      }
    };

    document.addEventListener('pointermove', onMove, { passive: false });
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
  }

  /* ====================== مكوّنات المهمة واليوم ====================== */

  function taskNode(task, dayKey) {
    const li = el('li', 'task');
    if (task.done) li.classList.add('is-done');
    li.dataset.id = task.id;
    li.dataset.day = dayKey;
    if (task.subsOpen) li.classList.add('is-open');

    const drag = el('button', 'drag');
    drag.type = 'button';
    drag.dataset.action = 'drag';
    drag.setAttribute('aria-label', `اسحب «${task.title}» لتغيير ترتيبه أو نقله ليوم تاني`);
    drag.innerHTML = ICON_DRAG;

    const check = el('button', 'check');
    check.type = 'button';
    check.dataset.action = 'toggle';
    check.setAttribute('aria-pressed', task.done ? 'true' : 'false');
    check.setAttribute('aria-label', task.done ? 'شيل علامة الإنجاز' : 'علّم كمهمة خلصت');
    check.innerHTML = ICON_CHECK;

    const body = el('div', 'task-body');
    const titleRow = el('div', 'task-title-row');
    if (task.time) {
      const time = el('span', 'task-time', task.time);
      time.setAttribute('dir', 'ltr');
      titleRow.append(time);
    }
    titleRow.append(el('span', 'task-title', task.title));
    if (task.tag && TAGS[task.tag] && task.tag !== 'habit') {
      titleRow.append(el('span', `tag ${TAGS[task.tag].cls}`, TAGS[task.tag].label));
    }
    const progress = subProgress(task);
    if (progress) titleRow.append(el('span', 'sub-badge', `${progress.done}/${progress.total}`));
    body.append(titleRow);

    const focusBtn = el('button', 'task-act');
    focusBtn.type = 'button';
    focusBtn.dataset.action = 'focus';
    focusBtn.setAttribute('aria-label', `ابدأ تركيز على «${task.title}»`);
    focusBtn.innerHTML = ICON_PLAY;

    const subsBtn = el('button', 'task-act');
    subsBtn.type = 'button';
    subsBtn.dataset.action = 'subs';
    subsBtn.setAttribute('aria-expanded', task.subsOpen ? 'true' : 'false');
    subsBtn.setAttribute('aria-label', `خطوات «${task.title}»`);
    subsBtn.innerHTML = ICON_LIST;

    const del = el('button', 'del');
    del.type = 'button';
    del.dataset.action = 'delete';
    del.setAttribute('aria-label', `امسح ${task.title}`);
    del.innerHTML = ICON_X;

    li.append(drag, check, body, focusBtn, subsBtn, del);
    if (task.subsOpen) li.append(subsNode(task));
    return li;
  }

  function dayCard(key) {
    const week = getWeek(app.week);
    const tasks = week.days[key];
    const d = parse(key);
    const done = tasks.filter((t) => t.done).length;

    const card = el('article', 'day-card');
    card.dataset.day = key;
    if (key === app.selected) card.classList.add('is-selected', 'is-active');
    if (key === todayKey()) card.classList.add('is-today');
    if (tasks.length && done === tasks.length) card.classList.add('is-done');

    const head = el('header', 'day-head');
    const nameWrap = el('div', 'd-name');
    nameWrap.append(el('h3', null, DAY_NAMES[dayIndex(key)]));
    nameWrap.append(el('span', 'd-date', `${d.getDate()} ${MONTHS[d.getMonth()]}`));
    if (key === todayKey()) nameWrap.append(el('span', 'today-tag', 'النهارده'));
    head.append(nameWrap, el('span', 'day-count', tasks.length ? `${done}/${tasks.length}` : 'فاضي'));

    const bar = el('div', 'day-bar');
    const fill = el('span');
    fill.style.width = tasks.length ? `${(done / tasks.length) * 100}%` : '0%';
    bar.append(fill);

    card.append(head, bar);

    const warns = warningsNode(key);
    if (warns) card.append(warns);

    const strip = chipStrip(key);
    if (strip) card.append(strip);

    const list = el('ul', 'tasks');
    if (tasks.length) tasks.forEach((t) => list.append(taskNode(t, key)));
    else {
      const empty = el('li', 'empty-day');
      empty.append(
        el('strong', null, 'اليوم فاضي'),
        el('span', null, 'اكتب مهمة تحت، أو دوس على اقتراح فوق.')
      );
      list.append(empty);
    }
    card.append(list);

    const roll = rolloverNode(key, tasks);
    if (roll) card.append(roll);

    const form = el('form', 'add-form');
    form.dataset.day = key;
    const input = document.createElement('input');
    input.type = 'text';
    input.name = 'title';
    input.placeholder = 'أضف مهمة…';
    input.autocomplete = 'off';
    input.maxLength = 120;
    input.setAttribute('aria-label', `مهمة جديدة يوم ${DAY_NAMES[dayIndex(key)]}`);
    const addBtn = el('button');
    addBtn.type = 'submit';
    addBtn.setAttribute('aria-label', 'أضف المهمة');
    addBtn.innerHTML = ICON_PLUS;
    form.append(input, addBtn);

    const tools = el('div', 'day-tools');
    const copy = el('button', 'copy-day', 'انسخ اليوم لباقي الأيام');
    copy.type = 'button';
    copy.dataset.action = 'copy';
    tools.append(copy);

    card.append(form, tools);

    const note = document.createElement('input');
    note.type = 'text';
    note.className = 'day-note';
    note.placeholder = 'سطر عن يومك…';
    note.maxLength = 140;
    note.autocomplete = 'off';
    note.value = (week.dayNotes && week.dayNotes[key]) || '';
    note.setAttribute('aria-label', `سطر عن يوم ${DAY_NAMES[dayIndex(key)]}`);
    note.addEventListener('input', () => {
      const target = getWeek(app.week);
      if (note.value.trim()) target.dayNotes[key] = note.value;
      else delete target.dayNotes[key];
      scheduleSave();
    });
    card.append(note);
    return card;
  }

  function notesCard() {
    const week = getWeek(app.week);
    const card = el('article', 'day-card notes-card');
    const head = el('header', 'day-head');
    const nameWrap = el('div', 'd-name');
    nameWrap.append(el('h3', null, 'ملاحظات الأسبوع'));
    head.append(nameWrap);
    const area = document.createElement('textarea');
    area.placeholder = 'أي حاجة عايز تفتكرها الأسبوع ده…';
    area.value = week.notes;
    area.maxLength = 2000;
    area.setAttribute('aria-label', 'ملاحظات الأسبوع');
    area.addEventListener('input', () => {
      getWeek(app.week).notes = area.value;
      scheduleSave();
    });
    card.append(head, area);
    return card;
  }

  function renderGrid() {
    const grid = $('#weekGrid');
    grid.innerHTML = '';
    weekKeys(app.week).forEach((key) => grid.append(dayCard(key)));
    grid.append(notesCard());
  }

  /* ====================== رسم: الروتين + الاقتراحات ====================== */


  function suggestionGroup(title, hint, items, extraClass) {
    const group = el('div', `sug-group ${extraClass || ''}`.trim());
    const head = el('div', 'sug-head');
    head.append(el('h3', null, title));
    if (hint) head.append(el('span', 'sug-hint', hint));
    group.append(head);
    const chips = el('div', 'chips');
    items.forEach((item) => {
      const btn = el('button', `chip is-${item.tag || 'habit'}`);
      btn.type = 'button';
      btn.dataset.title = item.title;
      btn.dataset.tag = item.tag || '';
      const ico = el('span', 'chip-ico');
      ico.innerHTML = icon(item.icon || 'star');
      btn.append(ico, el('span', null, item.title), el('span', 'plus', '+'));
      if (item.why) btn.setAttribute('title', `مقترح لأن: ${item.why}`);
      chips.append(btn);
    });
    group.append(chips);
    return group;
  }

  function renderSuggestions() {
    const wrap = $('#suggestionList');
    wrap.innerHTML = '';
    const part = daypartOf(new Date().getHours());
    const smart = smartSuggestions(app.selected);
    wrap.append(
      suggestionGroup(
        'مقترح دلوقتي',
        dayIndex(app.selected) === 6 ? 'الجمعة' : daypartLabel(part),
        smart,
        'is-smart'
      )
    );

    const habits = habitList(6);
    if (habits.length) {
      wrap.append(
        suggestionGroup(
          'عاداتك المتكررة',
          'مهام بتكتبها كتير',
          habits.map((h) => ({ title: h.title, tag: h.tag, icon: 'bookmark', why: `اتكتبت ${h.count} مرة` })),
          'is-habits'
        )
      );
    }

    SUGGESTIONS.forEach((section) => {
      wrap.append(suggestionGroup(section.group, '', section.items));
    });
  }

  /* ====================== رسم: المراجعة ====================== */

  function statRow(label, value, sub) {
    const row = el('div', 'rev-row');
    row.append(el('span', 'rev-label', label), el('strong', 'rev-value', value));
    if (sub) row.append(el('span', 'rev-sub', sub));
    return row;
  }

  function renderReview() {
    const body = $('#reviewBody');
    if (!body) return;
    body.innerHTML = '';

    const current = weekReport(app.week);
    const prevKey = iso(addDays(parse(app.week), -7));
    const previous = weekReport(prevKey);

    if (!current || !current.total) {
      const empty = el('div', 'empty-state');
      empty.append(
        el('p', 'empty-title', 'لسه مفيش حاجة نراجعها الأسبوع ده'),
        el('p', 'empty-text', 'ابدأ بمهمة واحدة النهارده، وبعد كام يوم هتلاقي هنا أرقامك: أكتر يوم إنتاجية، والتصنيفات اللي خدت وقتك.')
      );
      body.append(empty);
      return;
    }

    const delta = previous && previous.total ? current.pct - previous.pct : null;
    const deltaText =
      delta == null ? 'أول أسبوع عندك — الأسبوع الجاي نقدر نقارن.' :
      delta > 0 ? `أحسن من الأسبوع اللي فات بـ ${delta} نقطة` :
      delta < 0 ? `أقل من الأسبوع اللي فات بـ ${Math.abs(delta)} نقطة` : 'زي الأسبوع اللي فات بالظبط';

    const hero = el('div', 'rev-hero');
    hero.append(el('strong', 'rev-pct', `${current.pct}%`), el('span', 'rev-delta', deltaText));
    body.append(hero);

    if (current.best && current.best.done > 0) {
      body.append(
        statRow('أكتر يوم إنتاجية', DAY_NAMES[dayIndex(current.best.dayKey)], `${current.best.done} مهمة خلصت`)
      );
    }

    const tagLabels = { habit: 'ثوابت وعادات', study: 'دراسة', work: 'شغل ومحتوى' };
    const tagTotal = Object.values(current.byTag).reduce((a, b) => a + b, 0) || 1;
    const tags = el('div', 'rev-tags');
    Object.keys(current.byTag).forEach((tag) => {
      const count = current.byTag[tag];
      if (!count) return;
      const pct = Math.round((count / tagTotal) * 100);
      const row = el('div', `rev-tag is-${tag}`);
      const top = el('div', 'rev-tag-top');
      top.append(el('span', null, tagLabels[tag] || tag), el('span', 'rev-tag-num', `${pct}%`));
      const bar = el('div', 'rev-tag-bar');
      const fill = el('span');
      fill.style.width = `${pct}%`;
      bar.append(fill);
      row.append(top, bar);
      tags.append(row);
    });
    body.append(el('h3', 'rev-sub-title', 'التصنيفات'), tags);

    const days = el('div', 'rev-days');
    current.byDay.forEach((entry) => {
      const col = el('div', 'rev-day');
      const bar = el('div', 'rev-day-bar');
      const fill = el('span');
      const pct = entry.total ? Math.round((entry.done / entry.total) * 100) : 0;
      fill.style.height = `${Math.max(4, pct)}%`;
      if (pct === 0) fill.classList.add('is-zero');
      bar.append(fill);
      col.append(bar, el('small', null, DAY_NAMES[dayIndex(entry.dayKey)].slice(0, 3)));
      col.setAttribute('title', `${DAY_NAMES[dayIndex(entry.dayKey)]}: ${entry.done} من ${entry.total}`);
      days.append(col);
    });
    body.append(el('h3', 'rev-sub-title', 'الأسبوع يوم بيوم'), days);
  }

  /* ====================== الإحصائيات ====================== */

  function allDayEntries() {
    const entries = [];
    Object.keys(app.data.weeks || {}).forEach((weekKey) => {
      const week = app.data.weeks[weekKey];
      if (!week || !week.days) return;
      Object.keys(week.days).forEach((dayKey) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dayKey)) return;
        const tasks = week.days[dayKey] || [];
        if (!tasks.length) return;
        entries.push({ dayKey, done: tasks.filter((t) => t.done).length, total: tasks.length });
      });
    });
    entries.sort((a, b) => (a.dayKey < b.dayKey ? -1 : 1));
    return entries;
  }

  function streaks(entries) {
    const complete = new Set(
      entries.filter((entry) => entry.total > 0 && entry.done >= entry.total).map((entry) => entry.dayKey)
    );
    let longest = 0;
    let run = 0;
    let prev = null;
    entries.forEach((entry) => {
      if (!complete.has(entry.dayKey)) {
        run = 0;
        prev = null;
        return;
      }
      run = prev && iso(addDays(parse(prev), 1)) === entry.dayKey ? run + 1 : 1;
      if (run > longest) longest = run;
      prev = entry.dayKey;
    });
    const today = todayKey();
    let current = 0;
    let cursor = complete.has(today) ? today : iso(addDays(new Date(), -1));
    while (complete.has(cursor)) {
      current += 1;
      cursor = iso(addDays(parse(cursor), -1));
    }
    return { current, longest, completeDays: complete.size };
  }

  function statCard(value, label, sub) {
    const card = el('div', 'stat-card');
    card.append(el('strong', 'stat-value', value), el('span', 'stat-label', label));
    if (sub) card.append(el('span', 'stat-sub', sub));
    return card;
  }

  function renderStats() {
    const body = $('#statsBody');
    if (!body) return;
    body.innerHTML = '';
    const entries = allDayEntries();
    if (!entries.length) {
      const empty = el('div', 'empty-state');
      empty.append(
        el('p', 'empty-title', 'لسه مفيش أرقام'),
        el('p', 'empty-text', 'ضيف مهام وعلّم عليها لما تخلصها، وهتلاقي إحصائياتك هنا.')
      );
      body.append(empty);
      return;
    }

    const { current, longest, completeDays } = streaks(entries);
    const doneAll = entries.reduce((sum, entry) => sum + entry.done, 0);
    const totalAll = entries.reduce((sum, entry) => sum + entry.total, 0);
    const pctAll = totalAll ? Math.round((doneAll / totalAll) * 100) : 0;

    const grid = el('div', 'stats-grid');
    grid.append(
      statCard(`${current}`, current === 1 ? 'يوم كامل ورا بعض' : 'أيام كاملة ورا بعض', 'السلسلة الحالية'),
      statCard(`${longest}`, 'أطول سلسلة', 'رقمك القياسي'),
      statCard(`${completeDays}`, 'يوم مكتمل', 'كل مهامه خلصت'),
      statCard(`${pctAll}%`, 'إنجازك الكلي', `${doneAll} من ${totalAll} مهمة`)
    );
    body.append(grid);

    const currentWeek = weekReport(app.week);
    const prevWeek = weekReport(iso(addDays(parse(app.week), -7)));
    if (currentWeek && currentWeek.total) {
      const delta = prevWeek && prevWeek.total ? currentWeek.pct - prevWeek.pct : null;
      const deltaText =
        delta == null
          ? 'أول أسبوع بنقارن منه'
          : delta > 0
            ? `أحسن من اللي فات بـ ${delta} نقطة`
            : delta < 0
              ? `أقل من اللي فات بـ ${Math.abs(delta)} نقطة`
              : 'زي اللي فات بالظبط';
      body.append(el('h3', 'rev-sub-title', 'الأسبوع ده'));
      const hero = el('div', 'rev-hero');
      hero.append(el('strong', 'rev-pct', `${currentWeek.pct}%`), el('span', 'rev-delta', deltaText));
      body.append(hero);

      const days = el('div', 'rev-days');
      currentWeek.byDay.forEach((entry) => {
        const col = el('div', 'rev-day');
        const bar = el('div', 'rev-day-bar');
        const fill = el('span');
        const pct = entry.total ? Math.round((entry.done / entry.total) * 100) : 0;
        fill.style.height = `${Math.max(4, pct)}%`;
        if (pct === 0) fill.classList.add('is-zero');
        bar.append(fill);
        col.append(bar, el('small', null, DAY_NAMES[dayIndex(entry.dayKey)].slice(0, 3)));
        col.setAttribute('title', `${DAY_NAMES[dayIndex(entry.dayKey)]}: ${entry.done} من ${entry.total}`);
        days.append(col);
      });
      body.append(days);
    }
  }

  function openStats() {
    renderStats();
    $('#statsView').hidden = false;
  }

  function closeStats() {
    $('#statsView').hidden = true;
  }

  /* ====================== تصدير الأسبوع كصورة ====================== */

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  async function exportWeekImage() {
    try {
      const week = getWeek(app.week);
      const report = weekReport(app.week);
      try {
        await Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, 3000))]);
      } catch (_) {}

      const dark = document.documentElement.dataset.theme === 'dark';
      const colors = dark
        ? { bg: '#0d1214', panel: '#121a1c', text: '#e9efee', muted: '#8c9b99', accent: '#2fa886', line: '#232e30' }
        : { bg: '#f6f5f0', panel: '#ffffff', text: '#121a1c', muted: '#6d787a', accent: '#0e7a5f', line: '#e5e3da' };

      const W = 1080;
      const PAD = 64;
      const RIGHT = W - PAD;
      const cardH = 132;
      const gap = 14;
      const H = 262 + 7 * (cardH + gap) + 130;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      const font = (weight, size) => `${weight} ${size}px Cairo, sans-serif`;

      ctx.fillStyle = colors.bg;
      ctx.fillRect(0, 0, W, H);

      /* الترويسة */
      ctx.fillStyle = colors.accent;
      ctx.font = font(800, 60);
      ctx.fillText('قاوم', RIGHT, 92);
      ctx.fillStyle = colors.muted;
      ctx.font = font(600, 30);
      ctx.fillText($('#weekLabel').textContent || 'أسبوعك', RIGHT, 152);
      const pct = report && report.total ? report.pct : 0;
      ctx.fillStyle = colors.text;
      ctx.font = font(800, 44);
      ctx.textAlign = 'left';
      ctx.fillText(`${pct}%`, PAD, 92);
      ctx.textAlign = 'right';

      /* شريط الإنجاز */
      rrect(ctx, PAD, 190, W - 2 * PAD, 26, 13);
      ctx.fillStyle = colors.line;
      ctx.fill();
      if (pct > 0) {
        const fillW = Math.max(26, ((W - 2 * PAD) * pct) / 100);
        rrect(ctx, W - PAD - fillW, 190, fillW, 26, 13);
        ctx.fillStyle = colors.accent;
        ctx.fill();
      }

      /* الأيام */
      let y = 262;
      weekKeys(app.week).forEach((dayKey) => {
        const tasks = week.days[dayKey] || [];
        const done = tasks.filter((t) => t.done).length;
        const note = (week.dayNotes && week.dayNotes[dayKey]) || '';

        rrect(ctx, PAD, y, W - 2 * PAD, cardH, 20);
        ctx.fillStyle = colors.panel;
        ctx.fill();

        ctx.fillStyle = colors.text;
        ctx.font = font(700, 32);
        const d = parse(dayKey);
        ctx.fillText(`${DAY_NAMES[dayIndex(dayKey)]} ${d.getDate()} ${MONTHS[d.getMonth()]}`, RIGHT - 28, y + 38);
        ctx.fillStyle = done && done === tasks.length ? colors.accent : colors.muted;
        ctx.font = font(600, 26);
        ctx.textAlign = 'left';
        ctx.fillText(tasks.length ? `${done}/${tasks.length}` : 'فاضي', PAD + 28, y + 38);
        ctx.textAlign = 'right';

        ctx.font = font(400, 25);
        let lineY = y + 72;
        const shown = tasks.length > 2 ? tasks.slice(0, 1) : tasks.slice(0, 2);
        shown.forEach((task) => {
          ctx.fillStyle = task.done ? colors.accent : colors.muted;
          ctx.fillText(task.done ? '✓' : '○', RIGHT - 28, lineY);
          ctx.fillStyle = colors.text;
          const title = task.title.length > 34 ? `${task.title.slice(0, 33)}…` : task.title;
          ctx.fillText(title, RIGHT - 64, lineY);
          lineY += 32;
        });
        if (tasks.length > shown.length) {
          ctx.fillStyle = colors.muted;
          ctx.fillText(`+${tasks.length - shown.length} مهمة كمان`, RIGHT - 64, lineY);
        } else if (!tasks.length && note) {
          ctx.fillStyle = colors.muted;
          ctx.fillText(note.length > 40 ? `${note.slice(0, 39)}…` : note, RIGHT - 28, lineY);
        }
        y += cardH + gap;
      });

      /* التذييل */
      ctx.fillStyle = colors.muted;
      ctx.font = font(600, 26);
      ctx.textAlign = 'center';
      ctx.fillText('قاوم — مخطط أسبوعك', W / 2, y + 36);
      ctx.font = font(700, 24);
      ctx.fillText('Hady Sleam', W / 2, y + 76);

      const link = document.createElement('a');
      link.download = `qawem-week-${app.week}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      return true;
    } catch (_) {
      return false;
    }
  }

  /* ====================== وضع التركيز ====================== */

  const focus = {
    dayKey: null,
    taskId: null,
    total: 25 * 60,
    left: 25 * 60,
    timer: null,
    running: false,
    audio: null,
    sessions: 0,
  };

  function focusSessionsToday() {
    const stored = app.data.focus;
    if (!stored || stored.date !== todayKey()) return 0;
    return stored.count || 0;
  }

  function bumpSession() {
    const stored = app.data.focus;
    const count = stored && stored.date === todayKey() ? (stored.count || 0) + 1 : 1;
    app.data.focus = { date: todayKey(), count };
    scheduleSave();
    focus.sessions = count;
    $('#focusMeta').textContent = `جلسات النهارده: ${count}`;
  }

  function paintTimer() {
    const minutes = Math.floor(focus.left / 60);
    const seconds = focus.left % 60;
    $('#focusTimer').textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    $('#focusTimer').classList.toggle('is-low', focus.left <= 60);
  }

  function stopTimer() {
    clearInterval(focus.timer);
    focus.timer = null;
    focus.running = false;
    $('#focusStart').textContent = 'ابدأ';
  }

  function startTimer() {
    if (focus.running) {
      stopTimer();
      return;
    }
    if (focus.left <= 0) focus.left = focus.total;
    focus.running = true;
    $('#focusStart').textContent = 'وقف مؤقت';
    focus.timer = setInterval(() => {
      focus.left -= 1;
      paintTimer();
      if (focus.left <= 0) {
        stopTimer();
        bumpSession();
        showToast('خلصت الجلسة. خد نفس وابدأ واحدة تانية.', false);
      }
    }, 1000);
  }

  function setFocusMode(minutes) {
    focus.total = minutes * 60;
    focus.left = focus.total;
    stopTimer();
    paintTimer();
    document.querySelectorAll('.focus-mode').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.min) === minutes);
    });
  }

  /* أصوات طبيعة مجانية (بدون موسيقى) — ملفات صغيرة محفوظة على سيرفر التطبيق نفسه.
     المصادر (Wikimedia Commons): مطر ورياح ملكية عامة، أجواء الريف CC BY 3.0 */
  const NATURE_SOUNDS = {
    rain: '/sounds/rain.mp3',
    wind: '/sounds/wind.ogg',
    farm: '/sounds/farm.ogg',
  };

  function soundStatus(msg) {
    const line = $('#soundStatus');
    if (!line) return;
    line.textContent = msg || '';
    line.hidden = !msg;
  }

  function stopNature() {
    if (focus.audio) {
      try { focus.audio.pause(); } catch (_) {}
      focus.audio = null;
    }
    soundStatus('');
  }

  function setFocusSound(mode) {
    stopNature();
    const src = NATURE_SOUNDS[mode];
    if (!src) return;
    try {
      const audio = new Audio(src);
      audio.loop = true;
      audio.volume = 0.5;
      focus.audio = audio;
      soundStatus('بيحمّل الصوت…');
      const fail = () => {
        if (focus.audio !== audio) return;
        stopNature();
        $('#focusSound').value = 'off';
        soundStatus('الصوت مش راضي يشتغل. اتأكد من النت وجرّب تاني.');
      };
      audio.addEventListener('playing', () => {
        if (focus.audio === audio) soundStatus('شغال في الخلفية');
      });
      audio.addEventListener('waiting', () => {
        if (focus.audio === audio) soundStatus('بيحمّل الصوت…');
      });
      audio.addEventListener('error', fail);
      const attempt = audio.play();
      if (attempt && attempt.catch) attempt.catch(fail);
    } catch (_) {
      soundStatus('الصوت مش راضي يشتغل. جرّب تاني.');
    }
  }

  function openFocus(dayKey, taskId) {
    const task = (getWeek(app.week).days[dayKey] || []).find((t) => t.id === taskId);
    if (!task) return;
    focus.dayKey = dayKey;
    focus.taskId = taskId;
    $('#focusTitle').textContent = task.title;
    $('#focusDay').textContent = `${DAY_NAMES[dayIndex(dayKey)]}${task.time ? ' · ' + task.time : ''}`;
    focus.sessions = focusSessionsToday();
    $('#focusMeta').textContent = `جلسات النهارده: ${focus.sessions}`;
    setFocusMode(Math.round(focus.total / 60) || 25);
    const overlay = $('#focus');
    overlay.hidden = false;
    document.body.classList.add('is-focusing');
    $('#focusStart').focus();
  }

  function closeFocus() {
    stopTimer();
    $('#focusSound').value = 'off';
    stopNature();
    $('#focus').hidden = true;
    document.body.classList.remove('is-focusing');
    focus.dayKey = null;
    focus.taskId = null;
  }


  function renderAll() {
    renderWeekLabel();
    renderHero();
    renderTabs();
    renderTargetSelect();
    renderGrid();
    renderSuggestions();
    renderReview();
  }

  /* ============================ عمليات ============================ */

  const snapshot = () => JSON.stringify(app.data);

  function restore(json) {
    app.data = JSON.parse(json);
    saveNow();
    renderAll();
  }

  function showToast(text, undoable) {
    const toast = $('#toast');
    $('#toastText').textContent = text;
    $('#toastUndo').style.display = undoable ? '' : 'none';
    toast.classList.add('is-visible');
    clearTimeout(app.toastTimer);
    app.toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 4200);
  }

  function addTask(dayKey, title, opts = {}) {
    const clean = String(title || '').trim().slice(0, 120);
    if (!clean) return false;
    const week = getWeek(app.week);
    if (!week.days[dayKey]) week.days[dayKey] = [];
    const exists = week.days[dayKey].some(
      (t) => t.title === clean && (t.time || '') === (opts.time || '')
    );
    if (exists) return false;
    week.days[dayKey].push({
      id: uid(),
      title: clean,
      time: opts.time || '',
      tag: opts.tag || '',
      done: false,
      subs: opts.subs || [],
    });
    return true;
  }

  function afterMutation() {
    scheduleSave();
    renderAll();
  }

  function setSelected(key) {
    app.selected = key;
    try {
      localStorage.setItem(UI_KEY, JSON.stringify({ selected: key }));
    } catch (_) {}
    renderTabs();
    renderTargetSelect();
    document.querySelectorAll('.day-card').forEach((card) => {
      card.classList.toggle('is-selected', card.dataset.day === key);
      card.classList.toggle('is-active', card.dataset.day === key);
    });
  }

  /* ============================ الثيم ============================ */

  function applyTheme(theme) {
    const value = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = value;
    try {
      localStorage.setItem(THEME_KEY, value);
    } catch (_) {}
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', value === 'dark' ? '#0d1214' : '#0E7A5F');
    const btn = $('#themeBtn');
    if (btn) {
      const label = value === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      btn.setAttribute('aria-pressed', value === 'dark' ? 'true' : 'false');
    }
  }

  function initTheme() {
    let saved = 'light';
    try {
      saved = localStorage.getItem(THEME_KEY) || 'light';
    } catch (_) {}
    applyTheme(saved);
    $('#themeBtn').addEventListener('click', () => {
      applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    });
  }

  /* ============================ PWA ============================ */

  let installPrompt = null;

  function initPwa() {
    if ('serviceWorker' in navigator) {
      /* لو نسخة جديدة من التطبيق نزلت، حدّث الصفحة مرة واحدة عشان تاخد الكود الجديد */
      let hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || initPwa.refreshed) return;
        initPwa.refreshed = true;
        window.location.reload();
      });
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      });
    }

    const btn = $('#installBtn');
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const isiOS = /iphone|ipad|ipod/i.test(navigator.userAgent);

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      installPrompt = event;
      btn.hidden = false;
    });

    window.addEventListener('appinstalled', () => {
      installPrompt = null;
      btn.hidden = true;
      showToast('تمام، قاوم اتثبّت على جهازك.', false);
    });

    if (!standalone && isiOS) btn.hidden = false;

    btn.addEventListener('click', async () => {
      if (installPrompt) {
        installPrompt.prompt();
        try {
          const choice = await installPrompt.userChoice;
          if (choice && choice.outcome === 'accepted') btn.hidden = true;
        } catch (_) {}
        installPrompt = null;
        return;
      }
      showToast(
        isiOS
          ? 'على الآيفون: زرار المشاركة ثم «إضافة إلى الشاشة الرئيسية».'
          : 'من قائمة المتصفح اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».',
        false
      );
    });
  }

  /* ============================ الدخول ============================ */

  function setAuthMode(mode) {
    app.mode = mode === 'signup' ? 'signup' : 'login';
    const signup = app.mode === 'signup';
    $('#tabLogin').classList.toggle('is-active', !signup);
    $('#tabSignup').classList.toggle('is-active', signup);
    $('#tabLogin').setAttribute('aria-selected', String(!signup));
    $('#tabSignup').setAttribute('aria-selected', String(signup));
    $('#nameField').hidden = !signup;
    $('#passwordHint').hidden = !signup;
    $('#authSubmit').textContent = signup ? 'اعمل الحساب' : 'دخول';
    $('#authFoot').innerHTML = signup
      ? 'عندك حساب بالفعل؟ <button type="button" class="link-btn" data-switch="login">ادخل</button>'
      : 'مش عندك حساب؟ <button type="button" class="link-btn" data-switch="signup">اعمل حساب جديد</button>';
    $('#authPassword').setAttribute('autocomplete', signup ? 'new-password' : 'current-password');
    setAuthError('');
  }

  function setAuthError(message) {
    const box = $('#authError');
    if (!message) {
      box.hidden = true;
      box.textContent = '';
      return;
    }
    box.textContent = message;
    box.hidden = false;
  }

  function setAuthBusy(busy) {
    app.busy = busy;
    const btn = $('#authSubmit');
    btn.disabled = busy;
    btn.textContent = busy ? 'لحظة…' : app.mode === 'signup' ? 'اعمل الحساب' : 'دخول';
  }

  async function submitAuth(event) {
    event.preventDefault();
    if (app.busy) return;
    const email = $('#authEmail').value.trim().toLowerCase();
    const password = $('#authPassword').value;
    const name = $('#authName').value.trim();

    setAuthError('');
    // نفس قواعد السيرفر (public/email.js) عشان الرسالة تظهر فورًا، والسيرفر هو الحكم النهائي.
    const emailOk = window.QawemEmail
      ? window.QawemEmail.isValidEmail(email)
      : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
    if (!emailOk) {
      setAuthError(AUTH_ERRORS.invalid_email);
      $('#authEmail').focus();
      return;
    }
    if (password.length < 8) {
      setAuthError('الباسورد لازم 8 حروف على الأقل.');
      $('#authPassword').focus();
      return;
    }

    setAuthBusy(true);
    try {
      const path = app.mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const body = app.mode === 'signup' ? { name, email, password } : { email, password };
      const data = await api(path, { method: 'POST', body: JSON.stringify(body) });
      app.user = data.user;
      try {
        localStorage.setItem(USER_KEY, JSON.stringify(app.user));
      } catch (_) {}
      $('#authPassword').value = '';
      await enterApp();
    } catch (err) {
      setAuthError(AUTH_ERRORS[err.code] || AUTH_ERRORS.server_error);
    } finally {
      setAuthBusy(false);
    }
  }

  function showAuth() {
    app.user = null;
    stopNature();
    closeUserMenu();
    $('#appView').hidden = true;
    $('#verifyView').hidden = true;
    $('#authView').hidden = false;
    $('#topnav').hidden = true;
    $('#appActions').hidden = true;
    document.title = 'قاوم — دخول';
    setTimeout(() => $('#authEmail').focus(), 60);
  }

  function showVerify() {
    stopNature();
    closeUserMenu();
    $('#authView').hidden = true;
    $('#appView').hidden = true;
    $('#topnav').hidden = true;
    $('#appActions').hidden = true;
    $('#verifyView').hidden = false;
    $('#verifyEmail').textContent = (app.user && app.user.email) || '';
    document.title = 'قاوم — فعّل إيميلك';
  }

  function setVerifyMsg(text) {
    const box = $('#verifyMsg');
    box.textContent = text || '';
    box.hidden = !text;
  }

  async function verifyCheck() {
    try {
      const data = await api('/api/auth/me');
      if (data && data.user && data.user.verified !== false) {
        app.user = data.user;
        await enterApp();
      } else {
        setVerifyMsg('لسه مفعّلتش. دوس على اللينك في الإيميل الأول.');
      }
    } catch (_) {
      setVerifyMsg(AUTH_ERRORS.offline);
    }
  }

  async function verifyResend() {
    try {
      await api('/api/auth/resend', { method: 'POST', body: '{}' });
      setVerifyMsg('بعتنا اللينك تاني. استنى دقيقة وبص في Spam كمان.');
    } catch (err) {
      setVerifyMsg(AUTH_ERRORS[err.code] || AUTH_ERRORS.server_error);
    }
  }

  async function enterApp() {
    $('#verifyView').hidden = true;
    if (app.user && app.user.verified === false) {
      app.statePrefetch = null;
      return showVerify();
    }
    $('#authView').hidden = true;
    $('#appView').hidden = false;
    $('#topnav').hidden = false;
    $('#appActions').hidden = false;
    document.title = 'قاوم — مخطط الأسبوع';
    if (app.user) {
      const displayName = app.user.name || 'صاحب الخطة';
      const initial = displayName.trim().charAt(0) || 'ق';
      $('#userName').textContent = displayName;
      const greet = $('#greetName');
      if (greet) greet.textContent = displayName.split(' ')[0];
      $('#userAvatar').textContent = initial;
      $('#popName').textContent = displayName;
      $('#popAvatar').textContent = initial;
      $('#popEmail').textContent = app.user.email || '';
      try {
        localStorage.setItem(USER_KEY, JSON.stringify(app.user));
      } catch (_) {}
    }
    await loadPlan();
  }

  function openDeleteModal() {
    const modal = $('#deleteModal');
    $('#deletePassword').value = '';
    $('#deleteError').hidden = true;
    modal.hidden = false;
    setTimeout(() => $('#deletePassword').focus(), 50);
  }

  function closeDeleteModal() {
    $('#deleteModal').hidden = true;
  }

  function deleteError(msg) {
    const el = $('#deleteError');
    el.textContent = msg;
    el.hidden = false;
  }

  async function deleteAccount() {
    const password = $('#deletePassword').value;
    if (!password) {
      deleteError('اكتب كلمة السر الأول.');
      return;
    }
    const btn = $('#deleteConfirmBtn');
    btn.disabled = true;
    try {
      await api('/api/account/delete', { method: 'POST', body: JSON.stringify({ password }) });
    } catch (_) {
      btn.disabled = false;
      deleteError('كلمة السر غلط أو حصل خطأ. محذفناش حاجة.');
      return;
    }
    closeDeleteModal();
    try {
      clearLocalPlan();
    } catch (_) {}
    app.user = null;
    app.data = { version: 2, weeks: {} };
    showAuth();
    showToast('اتحذف حسابك وكل بياناتك.', false);
  }

  async function logout() {
    try {
      await api('/api/auth/logout', { method: 'POST', body: '{}' });
    } catch (_) {}
    try {
      clearLocalPlan();
    } catch (_) {}
    app.user = null;
    app.data = { version: 2, weeks: {} };
    showAuth();
    showToast('خرجت من حسابك.', false);
  }

  /* ============================ الأحداث ============================ */

  function bindPlanner() {
    $('#weekGrid').addEventListener('submit', (event) => {
      const form = event.target.closest('.add-form');
      if (!form) return;
      event.preventDefault();
      const input = form.querySelector('input');
      if (addTask(form.dataset.day, input.value)) {
        input.value = '';
        afterMutation();
        const fresh = document.querySelector(
          `.day-card[data-day="${form.dataset.day}"] .add-form input`
        );
        if (fresh) fresh.focus();
      }
    });

    $('#weekGrid').addEventListener('click', (event) => {
      const btn = event.target.closest('[data-action]');
      const card = event.target.closest('.day-card');
      if (!card) return;
      const dayKey = card.dataset.day;

      if (!btn) {
        if (event.target.closest('.day-head')) setSelected(dayKey);
        return;
      }

      if (btn.dataset.action === 'toggle') {
        const id = btn.closest('.task').dataset.id;
        const task = getWeek(app.week).days[dayKey].find((t) => t.id === id);
        if (task) {
          task.done = !task.done;
          afterMutation();
        }
      }

      if (btn.dataset.action === 'delete') {
        const id = btn.closest('.task').dataset.id;
        const week = getWeek(app.week);
        const idx = week.days[dayKey].findIndex((t) => t.id === id);
        if (idx > -1) {
          app.undo = snapshot();
          const [removed] = week.days[dayKey].splice(idx, 1);
          afterMutation();
          showToast(`اتمسحت «${removed.title}»`, true);
        }
      }

      if (btn.dataset.action === 'copy') {
        const week = getWeek(app.week);
        const source = week.days[dayKey] || [];
        if (!source.length) {
          showToast('اليوم ده فاضي، مفيش حاجة تتنسخ');
          return;
        }
        app.undo = snapshot();
        let added = 0;
        weekKeys(app.week).forEach((key) => {
          if (key === dayKey) return;
          source.forEach((t) => {
            if (!week.days[key].some((x) => x.title === t.title)) {
              week.days[key].push({ ...t, id: uid(), done: false });
              added += 1;
            }
          });
        });
        afterMutation();
        showToast(added ? `اتنسخ ${added} مهمة على باقي الأيام` : 'كله موجود بالفعل', Boolean(added));
      }
    });

    $('#dayTabs').addEventListener('click', (event) => {
      const tab = event.target.closest('.day-tab');
      if (tab) setSelected(tab.dataset.day);
    });

    $('#targetDay').addEventListener('change', (event) => setSelected(event.target.value));

    $('#suggestionList').addEventListener('click', (event) => {
      const chip = event.target.closest('.chip');
      if (!chip) return;
      const targets = $('#allDays').checked ? weekKeys(app.week) : [app.selected];
      app.undo = snapshot();
      let added = 0;
      targets.forEach((key) => {
        if (addTask(key, chip.dataset.title, { tag: chip.dataset.tag })) added += 1;
      });
      afterMutation();
      showToast(
        added
          ? $('#allDays').checked
            ? `اتضاف على ${added} يوم`
            : `اتضاف على ${DAY_NAMES[dayIndex(app.selected)]}`
          : 'الاقتراح ده موجود بالفعل',
        Boolean(added)
      );
    });


    $('#toastUndo').addEventListener('click', () => {
      if (!app.undo) return;
      restore(app.undo);
      app.undo = null;
      $('#toast').classList.remove('is-visible');
    });

    $('#prevWeek').addEventListener('click', () => {
      app.week = iso(addDays(parse(app.week), -7));
      app.selected = weekKeys(app.week)[0];
      getWeek(app.week);
      renderAll();
    });

    $('#nextWeek').addEventListener('click', () => {
      app.week = iso(addDays(parse(app.week), 7));
      app.selected = weekKeys(app.week)[0];
      getWeek(app.week);
      renderAll();
    });

    $('#todayBtn').addEventListener('click', () => {
      app.week = iso(weekStartOf(new Date()));
      app.selected = todayKey();
      getWeek(app.week);
      renderAll();
      document.getElementById('planner').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    $('#shareBtn').addEventListener('click', async () => {
      const url = window.location.origin;
      try {
        if (navigator.share) {
          await navigator.share({ title: 'قاوم — مخطط الأسبوع', url });
          return;
        }
        await navigator.clipboard.writeText(url);
        showToast('اللينك اتنسخ، ابعته لأي حد');
      } catch (_) {
        showToast(`اللينك: ${url}`, false);
      }
    });
  }

  function bindAuth() {
    $('#tabLogin').addEventListener('click', () => setAuthMode('login'));
    $('#tabSignup').addEventListener('click', () => setAuthMode('signup'));
    $('#authForm').addEventListener('submit', submitAuth);
    $('#verifyCheck').addEventListener('click', verifyCheck);
    $('#verifyResend').addEventListener('click', verifyResend);
    $('#verifyLogout').addEventListener('click', logout);
    $('#switchMode').addEventListener('click', () => setAuthMode('signup'));
    $('#authFoot').addEventListener('click', (event) => {
      const btn = event.target.closest('[data-switch]');
      if (btn) setAuthMode(btn.dataset.switch);
    });

    $('#revealBtn').addEventListener('click', () => {
      const input = $('#authPassword');
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      $('#revealBtn').textContent = show ? 'إخفاء' : 'إظهار';
      $('#revealBtn').setAttribute('aria-label', show ? 'إخفاء الباسورد' : 'إظهار الباسورد');
    });

    ['#authEmail', '#authPassword', '#authName'].forEach((sel) => {
      $(sel).addEventListener('input', () => setAuthError(''));
    });

    $('#logoutBtn').addEventListener('click', () => {
      closeUserMenu();
      logout();
    });

    $('#deleteAccountBtn').addEventListener('click', () => {
      closeUserMenu();
      openDeleteModal();
    });

    $('#deleteConfirmBtn').addEventListener('click', deleteAccount);
    $('#deleteCancelBtn').addEventListener('click', closeDeleteModal);
    $('#deletePassword').addEventListener('keydown', (event) => {
      if (event.key === 'Enter') deleteAccount();
      if (event.key === 'Escape') closeDeleteModal();
    });

    bindUserMenu();
  }

  /* ======================== قائمة الحساب ======================== */

  function openUserMenu() {
    const pop = $('#userPop');
    if (!pop) return;
    pop.hidden = false;
    $('#userChip').setAttribute('aria-expanded', 'true');
  }

  function closeUserMenu() {
    const pop = $('#userPop');
    if (!pop || pop.hidden) return;
    pop.hidden = true;
    $('#userChip').setAttribute('aria-expanded', 'false');
  }

  function bindUserMenu() {
    const chip = $('#userChip');
    const pop = $('#userPop');
    if (!chip || !pop) return;

    chip.addEventListener('click', (event) => {
      event.stopPropagation();
      if (pop.hidden) openUserMenu();
      else closeUserMenu();
    });

    document.addEventListener('click', (event) => {
      if (pop.hidden) return;
      if (!pop.contains(event.target) && !chip.contains(event.target)) closeUserMenu();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !pop.hidden) {
        closeUserMenu();
        chip.focus();
      }
    });
  }

  /* ====================== أحداث v2 ====================== */

  function pendingTargets(dayKey, count) {
    const week = weekKeys(app.week);
    const start = week.indexOf(dayKey);
    let targets = week.slice(start + 1);
    if (!targets.length) {
      const nextWeek = iso(addDays(parse(app.week), 7));
      targets = weekKeys(nextWeek).slice(0, count || 7);
    }
    return targets;
  }

  function rollPending(dayKey, mode) {
    const week = getWeek(app.week);
    const tasks = week.days[dayKey] || [];
    const pending = tasks.filter((t) => !t.done);
    if (!pending.length) return;
    app.undo = snapshot();

    if (mode === 'cancel') {
      week.days[dayKey] = tasks.filter((t) => t.done);
      afterMutation();
      showToast(`اتشالوا ${pending.length} مهمة ما خلصتش`, true);
      return;
    }

    if (mode === 'tomorrow') {
      const [nextDay] = pendingTargets(dayKey, 1);
      const targetWeek = getWeek(iso(weekStartOf(parse(nextDay))));
      if (!targetWeek.days[nextDay]) targetWeek.days[nextDay] = [];
      pending.forEach((task) => {
        targetWeek.days[nextDay].push({ ...task, id: uid(), done: false, subsOpen: false });
      });
      week.days[dayKey] = tasks.filter((t) => t.done);
      afterMutation();
      showToast(`اترحّلوا ${pending.length} مهمة لـ ${DAY_NAMES[dayIndex(nextDay)]}`, true);
      return;
    }

    const targets = pendingTargets(dayKey, pending.length);
    if (!targets.length) return;
    pending.forEach((task, i) => {
      const target = targets[i % targets.length];
      const targetWeek = getWeek(iso(weekStartOf(parse(target))));
      if (!targetWeek.days[target]) targetWeek.days[target] = [];
      targetWeek.days[target].push({ ...task, id: uid(), done: false, subsOpen: false });
    });
    week.days[dayKey] = tasks.filter((t) => t.done);
    afterMutation();
    showToast(`اتوزّعوا ${pending.length} مهمة على ${targets.length} يوم`, true);
  }

  function bindV2() {
    const grid = $('#weekGrid');

    grid.addEventListener('pointerdown', (event) => {
      const handle = event.target.closest('[data-action="drag"]');
      if (!handle) return;
      const li = handle.closest('.task');
      if (li) startDrag(event, li);
    });

    grid.addEventListener('click', (event) => {
      const quick = event.target.closest('[data-quick]');
      if (quick) {
        app.undo = snapshot();
        const added = addTask(app.selected, quick.dataset.quick, { tag: quick.dataset.tag });
        afterMutation();
        showToast(added ? `اتضافت «${quick.dataset.quick}»` : 'المهمة دي موجودة بالفعل', Boolean(added));
        return;
      }

      const btn = event.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'more-suggestions') {
        const target = $('#suggestions');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      const card = event.target.closest('.day-card');
      if (!card) return;
      const dayKey = card.dataset.day;
      const li = btn.closest('.task');
      const id = li && li.dataset.id;
      const week = getWeek(app.week);
      const task = id ? (week.days[dayKey] || []).find((t) => t.id === id) : null;

      if (action === 'focus' && task) {
        openFocus(dayKey, id);
        return;
      }

      if (action === 'subs' && task) {
        task.subsOpen = !task.subsOpen;
        afterMutation();
        return;
      }

      if (action === 'sub-toggle' && task) {
        const sub = (task.subs || []).find((s) => s.id === btn.dataset.sub);
        if (sub) {
          sub.done = !sub.done;
          if (task.subs.every((s) => s.done)) task.done = true;
          afterMutation();
        }
        return;
      }

      if (action === 'sub-delete' && task) {
        task.subs = (task.subs || []).filter((s) => s.id !== btn.dataset.sub);
        afterMutation();
        return;
      }

      if (action === 'roll-tomorrow') return rollPending(dayKey, 'tomorrow');
      if (action === 'roll-spread') return rollPending(dayKey, 'spread');
      if (action === 'roll-cancel') return rollPending(dayKey, 'cancel');
    });

    grid.addEventListener('submit', (event) => {
      const form = event.target.closest('.sub-form');
      if (!form) return;
      event.preventDefault();
      const li = form.closest('.task');
      const card = form.closest('.day-card');
      if (!li || !card) return;
      const input = form.querySelector('input');
      const value = String(input.value || '').trim().slice(0, 80);
      if (!value) return;
      const task = (getWeek(app.week).days[card.dataset.day] || []).find((t) => t.id === li.dataset.id);
      if (!task) return;
      task.subs = task.subs || [];
      task.subs.push({ id: uid(), title: value, done: false });
      task.subsOpen = true;
      if (task.done) task.done = false;
      afterMutation();
    });



    const ctaAdd = $('#ctaAdd');
    if (ctaAdd) {
      ctaAdd.addEventListener('click', () => {
        const planner = $('#planner');
        if (planner) planner.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const input = document.querySelector(
          `.day-card[data-day="${app.selected}"] .add-form input`
        );
        if (input) setTimeout(() => input.focus({ preventScroll: true }), 350);
      });
    }

    const reviewToggle = $('#reviewToggle');
    if (reviewToggle) {
      reviewToggle.addEventListener('click', () => {
        const body = $('#reviewBody');
        const open = body.hidden;
        body.hidden = !open;
        reviewToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        reviewToggle.textContent = open ? 'اقفل الملخص' : 'اعرض الملخص';
        if (open) renderReview();
      });
    }

    const statsBtn = $('#statsBtn');
    if (statsBtn) statsBtn.addEventListener('click', openStats);
    const statsOverlay = $('#statsView');
    if (statsOverlay) {
      $('#statsClose').addEventListener('click', closeStats);
      statsOverlay.addEventListener('click', (event) => {
        if (event.target === statsOverlay) closeStats();
      });
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !statsOverlay.hidden) closeStats();
      });
    }

    const exportBtn = $('#exportWeekBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', async () => {
        const ok = await exportWeekImage();
        showToast(ok ? 'الصورة نزلت، جاهزة للمشاركة' : 'معرفتش أعمل الصورة دلوقتي', false);
      });
    }

    const focusOverlay = $('#focus');
    if (focusOverlay) {
      $('#focusClose').addEventListener('click', closeFocus);
      $('#focusStart').addEventListener('click', startTimer);
      $('#focusDone').addEventListener('click', () => {
        if (focus.dayKey && focus.taskId) {
          const task = (getWeek(app.week).days[focus.dayKey] || []).find((t) => t.id === focus.taskId);
          if (task) task.done = true;
        }
        bumpSession();
        closeFocus();
        afterMutation();
        showToast('تمام! المهمة اتعلّمت خلصت.', false);
      });
      document.querySelectorAll('.focus-mode').forEach((btn) => {
        btn.addEventListener('click', () => setFocusMode(Number(btn.dataset.min)));
      });
      $('#focusSound').addEventListener('change', (event) => setFocusSound(event.target.value));
      focusOverlay.addEventListener('click', (event) => {
        if (event.target === focusOverlay) closeFocus();
      });
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !focusOverlay.hidden) closeFocus();
      });
    }
  }

  /* ============================ التشغيل ============================ */

  async function init() {
    initTheme();
    initPwa();
    bindAuth();
    bindPlanner();
    bindV2();

    try {
      const ui = JSON.parse(localStorage.getItem(UI_KEY) || 'null');
      if (ui && ui.selected && /^\d{4}-\d{2}-\d{2}$/.test(ui.selected)) {
        app.selected = ui.selected;
        app.week = iso(weekStartOf(parse(ui.selected)));
      }
    } catch (_) {}

    /* نبدأ تحميل الخطة مع التحقق من الحساب بالتوازي بدل ورا بعض */
    let hadUser = false;
    try {
      hadUser = !!(JSON.parse(localStorage.getItem(USER_KEY) || 'null') || {}).id;
    } catch (_) {}
    if (hadUser) {
      app.statePrefetch = api('/api/state');
      app.statePrefetch.catch(() => {});
    }
    try {
      const data = await api('/api/auth/me');
      if (!data || !data.user) {
        app.statePrefetch = null;
        clearLocalPlan();
        showAuth();
      } else {
        app.user = data.user;
        await enterApp();
      }
    } catch (err) {
      if (err.code === 'offline') app.statePrefetch = null;
      let cachedUser = null;
      try {
        cachedUser = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
      } catch (_) {}
      if (cachedUser && cachedUser.id) {
        app.user = cachedUser;
        await enterApp();
      } else {
        showAuth();
      }
      if (err.code === 'offline') {
        showToast('مفيش نت دلوقتي. بنشتغل من النسخة المحفوظة على الجهاز.', false);
      }
    }
    document.body.dataset.ready = 'true';
    countVisit();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

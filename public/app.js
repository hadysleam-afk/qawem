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
        { title: 'مياه 8 أكواب', tag: 'habit', icon: 'water' },
        { title: 'الصلاوات الخمس في وقتها', tag: 'habit', icon: 'star' },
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

  const TEMPLATES = [
    {
      id: 'normal',
      icon: 'calendar',
      name: 'يوم عادي',
      hint: 'كلية + كورس + حفظ + محتوى',
      blocks: [
        { time: '9:00 – 9:30', title: 'صحى وفطار', tag: 'habit' },
        { time: '9:30 – 11:00', title: 'مذاكرة كلية', tag: 'study' },
        { time: '11:00 – 12:45', title: 'كورس', tag: 'study' },
        { time: '12:45 – 1:45', title: 'صلاة وغدا', tag: 'habit' },
        { time: '1:45 – 3:15', title: 'مذاكرة كلية', tag: 'study' },
        { time: '3:15 – 4:00', title: 'فريلانس', tag: 'work' },
        { time: '4:00 – 5:00', title: 'محتوى', tag: 'work' },
        { time: '5:00 – 5:20', title: 'إنجليزي وقراءة', tag: 'habit' },
        { time: '5:20 – 6:30', title: 'حفظ وجه أول', tag: 'habit' },
        { time: '6:30 – 7:30', title: 'عشا', tag: 'habit' },
        { time: '7:30 – 9:00', title: 'كورس', tag: 'study' },
        { time: '9:00 – 9:45', title: 'حفظ وجه تاني', tag: 'habit' },
        { time: '9:45 – 10:15', title: 'مراجعة الحفظ', tag: 'habit' },
      ],
    },
    {
      id: 'light',
      icon: 'bookmark',
      name: 'يوم خفيف',
      hint: 'راحة ومهام خفيفة',
      blocks: [
        { time: '9:00 – 9:30', title: 'صحى وفطار', tag: 'habit' },
        { time: '9:30 – 10:30', title: 'قراءة أو مراجعة خفيفة', tag: 'study' },
        { time: '10:30 – 11:30', title: 'مشي أو مشوار قريب', tag: 'habit' },
        { time: '12:00 – 1:30', title: 'صلاة وغدا', tag: 'habit' },
        { time: '1:30 – 3:00', title: 'راحة أو قيلولة', tag: 'habit' },
        { time: '3:00 – 4:00', title: 'مهمة خفيفة في البيت', tag: 'habit' },
        { time: '4:00 – 5:00', title: 'هواية أو محتوى بتحبه', tag: 'habit' },
        { time: '5:00 – 5:30', title: 'قرآن وذكر', tag: 'habit' },
        { time: '7:00 – 8:00', title: 'عشا وقعدة مع الأهل', tag: 'habit' },
        { time: '8:00 – 9:00', title: 'تجهيز بكرة', tag: 'habit' },
      ],
    },
    {
      id: 'out',
      icon: 'bus',
      name: 'يوم مشاوير',
      hint: 'معظم اليوم بره',
      blocks: [
        { time: '9:00 – 9:30', title: 'صحى وفطار وتجهيز', tag: 'habit' },
        { time: '9:30 – 1:00', title: 'مشاوير الصبح', tag: 'habit' },
        { time: '1:00 – 2:30', title: 'صلاة وغدا وراحة', tag: 'habit' },
        { time: '2:30 – 5:00', title: 'باقي المشاوير', tag: 'habit' },
        { time: '5:00 – 6:00', title: 'رجوع وراحة', tag: 'habit' },
        { time: '6:00 – 7:00', title: 'ترتيب الحاجات اللي اتجابت', tag: 'habit' },
        { time: '7:30 – 8:30', title: 'عشا', tag: 'habit' },
        { time: '8:30 – 9:30', title: 'تلخيص اليوم وتجهيز بكرة', tag: 'habit' },
      ],
    },
    {
      id: 'study',
      icon: 'laptop',
      name: 'يوم مذاكرة تقيلة',
      hint: '٤ لـ ٦ ساعات مذاكرة',
      blocks: [
        { time: '9:00 – 9:30', title: 'صحى وفطار', tag: 'habit' },
        { time: '9:30 – 12:00', title: 'مذاكرة — بلوك أول', tag: 'study' },
        { time: '12:00 – 12:30', title: 'بريك مشي وميه', tag: 'habit' },
        { time: '12:30 – 2:00', title: 'مذاكرة — بلوك تاني', tag: 'study' },
        { time: '2:00 – 3:00', title: 'صلاة وغدا', tag: 'habit' },
        { time: '3:00 – 4:30', title: 'حل أسئلة وتطبيق', tag: 'study' },
        { time: '4:30 – 5:30', title: 'راحة', tag: 'habit' },
        { time: '5:30 – 6:30', title: 'تلخيص اللي اتذاكر', tag: 'study' },
        { time: '7:00 – 8:00', title: 'عشا', tag: 'habit' },
        { time: '8:00 – 9:00', title: 'مراجعة سريعة وتجهيز بكرة', tag: 'study' },
      ],
    },
    {
      id: 'exam',
      icon: 'clipboard',
      name: 'أسبوع الامتحانات',
      hint: 'الكلية 5 لـ 6 ساعات',
      blocks: [
        { time: '9:00 – 9:30', title: 'صحى وفطار', tag: 'habit' },
        { time: '9:30 – 12:30', title: 'مذاكرة كلية — بلوك أول', tag: 'study' },
        { time: '1:30 – 3:30', title: 'مذاكرة كلية — بلوك تاني', tag: 'study' },
        { time: '3:30 – 4:00', title: 'فريلانس سريع', tag: 'work' },
        { time: '4:00 – 5:00', title: 'كورس — واجب ومراجعة', tag: 'study' },
        { time: '5:00 – 6:00', title: 'مذاكرة كلية — بلوك تالت', tag: 'study' },
        { time: '6:00 – 6:20', title: 'إنجليزي وقراءة', tag: 'habit' },
        { time: '8:00 – 8:45', title: 'حفظ وجه واحد', tag: 'habit' },
        { time: '8:45 – 9:15', title: 'مراجعة الحفظ', tag: 'habit' },
        { time: '9:15 – 9:45', title: 'نشر من الجاهز', tag: 'work' },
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
    invalid_email: 'اكتب إيميل صح.',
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
    dhikrTimer: null,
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
    return week;
  }

  function seedWeek() {
    const week = getWeek(app.week);
    const starters = [
      { title: 'مياه 8 أكواب', tag: 'habit' },
      { title: 'الصلاوات الخمس في وقتها', tag: 'habit' },
      { title: 'إنجليزي 10 دقايق', tag: 'habit' },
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

  const ROUTINES = [
    {
      id: 'focus',
      name: 'روتين التركيز العميق',
      hint: 'بلوكين مذاكرة + بريك قصير',
      icon: 'cap',
      blocks: [
        { time: '9:30 – 11:00', title: 'تركيز عميق — بلوك أول', tag: 'study' },
        { time: '11:00 – 11:20', title: 'بريك قصير', tag: 'habit' },
        { time: '11:20 – 12:45', title: 'تركيز عميق — بلوك تاني', tag: 'study' },
      ],
    },
    {
      id: 'study',
      name: 'روتين المذاكرة',
      hint: 'ثلاث بلوكات 45 دقيقة',
      icon: 'bookmark',
      blocks: [
        { time: '1:45 – 2:30', title: 'مذاكرة — بلوك أول', tag: 'study' },
        { time: '2:30 – 2:45', title: 'بريك', tag: 'habit' },
        { time: '2:45 – 3:30', title: 'مذاكرة — بلوك تاني', tag: 'study' },
        { time: '3:30 – 4:15', title: 'مراجعة سريعة', tag: 'study' },
      ],
    },
    {
      id: 'night',
      name: 'روتين قبل النوم',
      hint: 'مراجعة + قراءة + تجهيز بكرة',
      icon: 'moon',
      blocks: [
        { time: '9:00 – 9:20', title: 'مراجعة الحفظ', tag: 'habit' },
        { time: '9:20 – 9:40', title: 'قراءة 10 دقايق', tag: 'habit' },
        { time: '9:40 – 10:00', title: 'تجهيز بكرة', tag: 'habit' },
      ],
    },
  ];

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

  async function loadPlan() {
    try {
      const data = await api('/api/state');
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

  function renderRoutines() {
    const wrap = $('#routineList');
    if (!wrap || wrap.childElementCount) return;
    ROUTINES.forEach((routine) => {
      const btn = el('button', 'routine-btn');
      btn.type = 'button';
      btn.dataset.routine = routine.id;
      const ico = el('span', 'r-icon');
      ico.innerHTML = icon(routine.icon);
      const text = el('span', 'r-text');
      text.append(el('strong', null, routine.name), el('small', null, routine.hint));
      const count = el('span', 'r-count', `${routine.blocks.length} مهام`);
      btn.append(ico, text, count);
      wrap.append(btn);
    });
  }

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

  function setAmbient(on) {
    if (!on) {
      if (focus.audio) {
        try {
          focus.audio.ctx.close();
        } catch (_) {}
        focus.audio = null;
      }
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const length = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      const gain = ctx.createGain();
      gain.gain.value = 0.06;
      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start();
      focus.audio = { ctx, source };
    } catch (_) {}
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

  /* ====================== صوت القرآن في الخلفية ====================== */

  const SURAH_NAMES = [
    'الفاتحة', 'البقرة', 'آل عمران', 'النساء', 'المائدة', 'الأنعام', 'الأعراف', 'الأنفال', 'التوبة', 'يونس',
    'هود', 'يوسف', 'الرعد', 'إبراهيم', 'الحجر', 'النحل', 'الإسراء', 'الكهف', 'مريم', 'طه',
    'الأنبياء', 'الحج', 'المؤمنون', 'النور', 'الفرقان', 'الشعراء', 'النمل', 'القصص', 'العنكبوت', 'الروم',
    'لقمان', 'السجدة', 'الأحزاب', 'سبأ', 'فاطر', 'يس', 'الصافات', 'ص', 'الزمر', 'غافر',
    'فصلت', 'الشورى', 'الزخرف', 'الدخان', 'الجاثية', 'الأحقاف', 'محمد', 'الفتح', 'الحجرات', 'ق',
    'الذاريات', 'الطور', 'النجم', 'القمر', 'الرحمن', 'الواقعة', 'الحديد', 'المجادلة', 'الحشر', 'الممتحنة',
    'الصف', 'الجمعة', 'المنافقون', 'التغابن', 'الطلاق', 'التحريم', 'الملك', 'القلم', 'الحاقة', 'المعارج',
    'نوح', 'الجن', 'المزمل', 'المدثر', 'القيامة', 'الإنسان', 'المرسلات', 'النبأ', 'النازعات', 'عبس',
    'التكوير', 'الانفطار', 'المطففين', 'الانشقاق', 'البروج', 'الطارق', 'الأعلى', 'الغاشية', 'الفجر', 'البلد',
    'الشمس', 'الليل', 'الضحى', 'الشرح', 'التين', 'العلق', 'القدر', 'البينة', 'الزلزلة', 'العاديات',
    'القارعة', 'التكاثر', 'العصر', 'الهمزة', 'الفيل', 'قريش', 'الماعون', 'الكوثر', 'الكافرون', 'النصر',
    'المسد', 'الإخلاص', 'الفلق', 'الناس',
  ];

  /* تلاوة الشيخ محمد صديق المنشاوي (مرتل) — مصدر مجاني موثوق quranicaudio.com */
  const QURAN_AUDIO_BASE = 'https://download.quranicaudio.com/quran/muhammad_siddeeq_al-minshaawee/';

  function stopQuran() {
    if (focus.quran) {
      try { focus.quran.audio.pause(); } catch (_) {}
      focus.quran = null;
    }
    const now = $('#quranNow');
    const next = $('#quranNext');
    if (now) now.hidden = true;
    if (next) next.hidden = true;
  }

  function playRandomSurah() {
    stopQuran();
    const n = 1 + Math.floor(Math.random() * 114);
    const audio = new Audio(QURAN_AUDIO_BASE + String(n).padStart(3, '0') + '.mp3');
    audio.play().catch(() => {
      showToast('مش قادر أشغّل التلاوة دلوقتي — اتأكد من النت.', true);
    });
    focus.quran = { audio, surah: n };
    const now = $('#quranNow');
    now.textContent = `سورة ${SURAH_NAMES[n - 1]}`;
    now.hidden = false;
    $('#quranNext').hidden = false;
  }

  function setFocusSound(mode) {
    setAmbient(mode === 'calm');
    if (mode === 'quran') playRandomSurah();
    else stopQuran();
  }

  function closeFocus() {
    stopTimer();
    $('#focusSound').value = 'off';
    setAmbient(false);
    stopQuran();
    $('#focus').hidden = true;
    document.body.classList.remove('is-focusing');
    focus.dayKey = null;
    focus.taskId = null;
  }

  function renderTemplates() {
    const wrap = $('#templateList');
    if (wrap.childElementCount) return;
    TEMPLATES.forEach((tpl) => {
      const btn = el('button', 'template-btn');
      btn.type = 'button';
      btn.dataset.template = tpl.id;
      const iconEl = el('span', 't-icon');
      iconEl.innerHTML = icon(tpl.icon);
      const text = el('span', 't-text');
      text.append(el('strong', null, tpl.name), el('small', null, tpl.hint));
      btn.append(iconEl, text);
      wrap.append(btn);
    });
  }

  /* ====================== الأذكار ====================== */

  const AYAT_AL_KURSI = 'اللَّهُ لَا إِلَهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ، لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ، لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ، مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ، يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ، وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ، وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ، وَلَا يَئُودُهُ حِفْظُهُمَا، وَهُوَ الْعَلِيُّ الْعَظِيمُ';
  const IKHLAS_MUAWWIDHAT = 'سورة الإخلاص: قُلْ هُوَ اللَّهُ أَحَدٌ، اللَّهُ الصَّمَدُ، لَمْ يَلِدْ وَلَمْ يُولَدْ، وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ. سورة الفلق: قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ، مِنْ شَرِّ مَا خَلَقَ، وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ، وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ، وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ. سورة الناس: قُلْ أَعُوذُ بِرَبِّ النَّاسِ، مَلِكِ النَّاسِ، إِلَهِ النَّاسِ، مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ، الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ، مِنَ الْجِنَّةِ وَالنَّاسِ';
  const SAYYID_ISTIGHFAR = 'اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك علي، وأبوء بذنبي فاغفر لي، فإنه لا يغفر الذنوب إلا أنت';
  const BISMILLAH_LLAZHI = 'بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم';
  const RADITU = 'رضيت بالله ربا، وبالإسلام دينا، وبمحمد صلى الله عليه وسلم نبيا';
  const HASBIYALLAH = 'حسبي الله لا إله إلا هو، عليه توكلت وهو رب العرش العظيم';

  const ADHKAR = {
    morning: [
      { t: `آية الكرسي: ${AYAT_AL_KURSI}`, c: 'مرة واحدة' },
      { t: IKHLAS_MUAWWIDHAT, c: '٣ مرات' },
      { t: 'أصبحنا وأصبح الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير، رب أسألك خير ما في هذا اليوم وخير ما بعده، وأعوذ بك من شر ما في هذا اليوم وشر ما بعده، رب أعوذ بك من الكسل وسوء الكبر، رب أعوذ بك من عذاب في النار وعذاب في القبر', c: 'مرة واحدة' },
      { t: `سيد الاستغفار: ${SAYYID_ISTIGHFAR}`, c: 'مرة واحدة' },
      { t: 'اللهم بك أصبحنا وبك أمسينا، وبك نحيا وبك نموت، وإليك النشور', c: 'مرة واحدة' },
      { t: BISMILLAH_LLAZHI, c: '٣ مرات' },
      { t: RADITU, c: '٣ مرات' },
      { t: HASBIYALLAH, c: '٧ مرات' },
      { t: 'سبحان الله وبحمده', c: '١٠٠ مرة' },
      { t: 'اللهم صل وسلم وبارك على نبينا محمد', c: '١٠ مرات' },
    ],
    evening: [
      { t: `آية الكرسي: ${AYAT_AL_KURSI}`, c: 'مرة واحدة' },
      { t: IKHLAS_MUAWWIDHAT, c: '٣ مرات' },
      { t: 'أمسينا وأمسى الملك لله، والحمد لله، لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير، رب أسألك خير ما في هذه الليلة وخير ما بعدها، وأعوذ بك من شر ما فيها وشر ما بعدها، رب أعوذ بك من الكسل وسوء الكبر، رب أعوذ بك من عذاب في النار وعذاب في القبر', c: 'مرة واحدة' },
      { t: 'اللهم بك أمسينا وبك أصبحنا، وبك نحيا وبك نموت، وإليك المصير', c: 'مرة واحدة' },
      { t: `سيد الاستغفار: ${SAYYID_ISTIGHFAR}`, c: 'مرة واحدة' },
      { t: BISMILLAH_LLAZHI, c: '٣ مرات' },
      { t: RADITU, c: '٣ مرات' },
      { t: HASBIYALLAH, c: '٧ مرات' },
      { t: 'أعوذ بكلمات الله التامات من شر ما خلق', c: '٣ مرات' },
      { t: 'سبحان الله وبحمده', c: '١٠٠ مرة' },
      { t: 'اللهم صل وسلم وبارك على نبينا محمد', c: '١٠ مرات' },
    ],
  };

  const REMINDER_DHIKR = [
    'اللهم صلِّ وسلم على نبينا محمد ﷺ',
    'سبحان الله',
    'الحمد لله',
    'لا إله إلا الله',
    'الله أكبر',
  ];

  const ADHKAR_KEY = 'qawem:adhkar:v1';
  let adhkarKind = 'morning';
  let dhikrIndex = 0;

  function adhkarSettings() {
    try {
      const s = JSON.parse(localStorage.getItem(ADHKAR_KEY) || 'null');
      if (s && typeof s === 'object') return { on: !!s.on, every: [15, 30, 60].includes(s.every) ? s.every : 30 };
    } catch (_) {}
    return { on: false, every: 30 };
  }

  function saveAdhkarSettings(s) {
    localStorage.setItem(ADHKAR_KEY, JSON.stringify(s));
  }

  function dhikrTick() {
    const dhikr = REMINDER_DHIKR[dhikrIndex % REMINDER_DHIKR.length];
    dhikrIndex += 1;
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('قاوم', { body: dhikr, icon: '/icons/icon-192.png' });
        return;
      } catch (_) {}
    }
    showToast(dhikr, false);
  }

  function stopDhikrReminders() {
    if (app.dhikrTimer) clearInterval(app.dhikrTimer);
    app.dhikrTimer = null;
  }

  function startDhikrReminders(minutes) {
    stopDhikrReminders();
    app.dhikrTimer = setInterval(dhikrTick, minutes * 60 * 1000);
  }

  function renderAdhkar() {
    const list = $('#adhkarList');
    if (!list) return;
    list.innerHTML = '';
    ADHKAR[adhkarKind].forEach((item) => {
      const card = document.createElement('div');
      card.className = 'dhikr';
      const text = document.createElement('p');
      text.className = 'dhikr-text';
      text.textContent = item.t;
      const count = document.createElement('span');
      count.className = 'dhikr-count';
      count.textContent = item.c;
      card.append(text, count);
      list.append(card);
    });
  }

  function bindAdhkar() {
    const remindToggle = $('#adhkarRemind');
    const everySelect = $('#adhkarEvery');
    if (!remindToggle || !everySelect) return;

    document.querySelectorAll('.adhkar-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        adhkarKind = btn.dataset.kind;
        document.querySelectorAll('.adhkar-tab').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
          b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
        });
        renderAdhkar();
      });
    });

    const settings = adhkarSettings();
    remindToggle.checked = settings.on;
    everySelect.value = String(settings.every);
    if (settings.on) startDhikrReminders(settings.every);

    remindToggle.addEventListener('change', () => {
      const s = adhkarSettings();
      s.on = remindToggle.checked;
      s.every = Number(everySelect.value);
      saveAdhkarSettings(s);
      if (s.on) {
        if ('Notification' in window && Notification.permission === 'default') {
          Notification.requestPermission().then((perm) => {
            if (perm !== 'granted') {
              showToast('الإشعارات مقفولة من المتصفح — التذكير هيظهر جوه التطبيق بس.', false);
            }
          });
        } else if ('Notification' in window && Notification.permission === 'denied') {
          showToast('الإشعارات مقفولة من المتصفح — التذكير هيظهر جوه التطبيق بس.', false);
        }
        startDhikrReminders(s.every);
        showToast('التذكير اشتغل — أول ذِكر بعد الفترة اللي اخترتها.', false);
      } else {
        stopDhikrReminders();
      }
    });

    everySelect.addEventListener('change', () => {
      const s = adhkarSettings();
      s.every = Number(everySelect.value);
      saveAdhkarSettings(s);
      if (s.on) startDhikrReminders(s.every);
    });
  }

  function renderAll() {
    renderWeekLabel();
    renderHero();
    renderTabs();
    renderTargetSelect();
    renderGrid();
    renderRoutines();
    renderSuggestions();
    renderTemplates();
    renderAdhkar();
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
    const email = $('#authEmail').value.trim();
    const password = $('#authPassword').value;
    const name = $('#authName').value.trim();

    setAuthError('');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setAuthError('اكتب إيميل صح.');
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
    stopDhikrReminders();
    closeUserMenu();
    $('#appView').hidden = true;
    $('#authView').hidden = false;
    $('#topnav').hidden = true;
    $('#appActions').hidden = true;
    document.title = 'قاوم — دخول';
    setTimeout(() => $('#authEmail').focus(), 60);
  }

  async function enterApp() {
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

    $('#templateList').addEventListener('click', (event) => {
      const btn = event.target.closest('.template-btn');
      if (!btn) return;
      const tpl = TEMPLATES.find((t) => t.id === btn.dataset.template);
      if (!tpl) return;
      app.undo = snapshot();
      let added = 0;
      tpl.blocks.forEach((block) => {
        if (addTask(app.selected, block.title, { time: block.time, tag: block.tag })) added += 1;
      });
      afterMutation();
      showToast(
        added
          ? `اتحمّل «${tpl.name}» على ${DAY_NAMES[dayIndex(app.selected)]}`
          : `«${tpl.name}» موجود بالفعل على اليوم ده`,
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

    const routines = $('#routineList');
    if (routines) {
      routines.addEventListener('click', (event) => {
        const btn = event.target.closest('[data-routine]');
        if (!btn) return;
        const routine = ROUTINES.find((r) => r.id === btn.dataset.routine);
        if (!routine) return;
        app.undo = snapshot();
        let added = 0;
        routine.blocks.forEach((block) => {
          if (addTask(app.selected, block.title, { time: block.time, tag: block.tag })) added += 1;
        });
        afterMutation();
        showToast(
          added
            ? `اتحمّل «${routine.name}» على ${DAY_NAMES[dayIndex(app.selected)]}`
            : `«${routine.name}» موجود بالفعل`,
          Boolean(added)
        );
      });
    }

    const toolsTabs = document.querySelectorAll('.tools-tab');
    toolsTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        toolsTabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle('is-active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
          const panel = document.getElementById(t.getAttribute('aria-controls'));
          if (panel) panel.hidden = !active;
        });
      });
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
      $('#quranNext').addEventListener('click', playRandomSurah);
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
    bindAdhkar();

    try {
      const ui = JSON.parse(localStorage.getItem(UI_KEY) || 'null');
      if (ui && ui.selected && /^\d{4}-\d{2}-\d{2}$/.test(ui.selected)) {
        app.selected = ui.selected;
        app.week = iso(weekStartOf(parse(ui.selected)));
      }
    } catch (_) {}

    try {
      const data = await api('/api/auth/me');
      if (!data || !data.user) {
        clearLocalPlan();
        showAuth();
      } else {
        app.user = data.user;
        await enterApp();
      }
    } catch (err) {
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
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

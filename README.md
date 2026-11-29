# قاوم — مخطط الأسبوع

مخطط أسبوعي عربي (RTL) بيشتغل على الموبايل والكمبيوتر: تكتب مهام كل يوم، تعلّم على اللي خلص،
وتبدأ من اقتراحات جاهزة (مياه، صلاة، قراءة، إنجليزي) وقوالب لجدولك. لكل مستخدم حساب، وخطته
بتتحفظ على السيرفر وتظهر على أي جهاز. التطبيق PWA — بيتثبّت على الشاشة الرئيسية ويفتح أوفلاين.

## المميزات

- **حساب ودخول**: تسجيل بسيط (اسم + إيميل + باسورد)، جلسات على السيرفر، خروج.
- **حفظ على السيرفر**: خطة كل مستخدم لوحدها (Postgres في الإنتاج، ملف JSON محليًا).
- **أسبوع كامل**: 7 أيام بداية من السبت، إضافة/تعليم/حذف مهمة، نسخ يوم لباقي الأيام، ملاحظات،
  تنقل بين الأسابيع، نسبة إنجاز اليوم والأسبوع.
- **اقتراحات وقوالب**: ثوابت يومية (مياه، صلاة، قراءة، إنجليزي، رياضة، نوم)، وقوالب أسبوع جاهزة.
- **وضع ليلي ونهاري** بزر واحد، والافتراضي نهاري. الاختيار بيتحفظ.
- **PWA**: manifest + أيقونات + service worker، يشتغل أوفلاين بعد أول زيارة.
- **أمان**: انظر القسم تحت.
- **خط Cairo مستضاف محليًا** (مش من Google) — أسرع ومش بيعتمد على طرف تالت.

## التشغيل محليًا

```bash
npm install
npm start          # http://localhost:4173
```

بدون `DATABASE_URL` التطبيق بيحفظ في `data/db.json` (مناسب للتجربة فقط).
لتجربة الحسابات فورًا:

```bash
npm run seed       # مستخدم تجريبي: demo@qawem.demo / qawem12345
```

> السكربت ده للتطوير المحلي بس: بيرفض يشتغل لو `NODE_ENV=production`، والنسخة المنشورة بتبدأ فاضية تمامًا (من غير حسابات أو جداول جاهزة) وكل مستخدم جديد بياخد أسبوع بداية عام (مياه، صلاوات، إنجليزي).

اختبارات شاملة (34 فحص: أمان، PWA، الواجهة، الحفظ):

```bash
npm test
```

فحوصات الإطلاق قبل النشر (18 فحص: نظافة النسخة من أي بيانات شخصية، عزل الحسابات، تصفير الكاش المحلي عند الخروج، بقاء البيانات بعد إعادة التشغيل):

```bash
npm run launch-checks
```

سكرين شوتس للمراجعة البصرية (محتاج Chrome مثبّت):

```bash
npm run shots
```

## متغيّرات البيئة

| المتغيّر | الغرض | الافتراضي |
| --- | --- | --- |
| `PORT` | بورت السيرفر | `4173` |
| `DATABASE_URL` | رابط Postgres (لو موجود بيستخدمه بدل ملف JSON) | — |
| `NODE_ENV` | `production` بيشغّل كوكي `Secure` و HSTS | — |
| `TRUST_PROXY` | `1` لو السيرفر ورا reverse proxy (Render/Heroku) عشان الـ IP الحقيقي للـ rate limit | — |

## الأمان

- **الباسورد**: `scrypt` (N=16384, r=8, p=1) مع salt عشوائي لكل مستخدم، ومقارنة `timingSafeEqual`.
- **الجلسات**: توكن عشوائي 32 بايت، بيتخزن في الداتابيز كـ SHA-256 hash بس، كوكي
  `HttpOnly` + `SameSite=Lax` + `Secure` في الإنتاج، صلاحية 30 يوم.
- **CSRF**: كل طلب معدّل (POST/PUT/DELETE) لازم يكون من نفس الأصل (فحص `Origin`/`Sec-Fetch-Site`)
  وكمان `Content-Type: application/json` — أي حاجة تانية تترفض 403/415.
- **Rate limiting**: تسجيل 8/ساعة لكل IP، دخول 30/15 دقيقة لكل IP و8/15 دقيقة لكل (IP + إيميل)،
  حفظ الخطة 120/5 دقايق لكل مستخدم.
- **XSS**: كل نص المستخدم بيتحط بـ `textContent` مش `innerHTML`، وCSP مافيهاش `unsafe-inline`
  للسكريبتات.
- **Security headers**: CSP، `X-Content-Type-Options: nosniff`، `X-Frame-Options: DENY`،
  `Referrer-Policy: no-referrer`، `Permissions-Policy`، COOP/CORP، وHSTS على HTTPS.
- **التحقق من المدخلات**: حدود طول لكل حقل، تحقق من صيغة الإيميل، حد أقصى لحجم الطلب
  (32KB للحساب، 512KB للخطة)، ومنع path traversal في الملفات الثابتة.

## هيكل المشروع

```
server.js              سيرفر HTTP بدون فريمورك (راوتس API + ملفات ثابتة + أمان)
lib/store.js           اختيار المخزن (Postgres أو JSON)
lib/store-pg.js        تخزين Postgres (بينشئ الجداول لوحده)
lib/store-json.js      تخزين ملف JSON (للتجربة المحلية)
public/index.html      الواجهة (شاشة دخول + المخطط)
public/styles.css      التصميم: نهاري/ليلي، RTL، متجاوب من 320px
public/app.js          كل التفاعلات (دخول، حفظ، مهام، ثيم، PWA)
public/sw.js           service worker
public/manifest.webmanifest
public/icons/          أيقونات التطبيق
public/fonts/          خط Cairo (woff2)
scripts/test.js        34 فحص آلي
scripts/launch-checks.js 18 فحص إطلاق (نظافة النسخة، عزل الحسابات، الكاش، إعادة التشغيل)
scripts/screenshots.js سكرين شوتس
scripts/seed-demo.js   مستخدم وخطة تجريبية (تطوير فقط)
```

## النشر (استضافة مجانية بسيرفر)

الخطة المقترحة: **Render** (Web Service مجاني) + **Neon** (Postgres مجاني).

1. ارفع الكود على GitHub.
2. Neon: اعمل مشروع، وخد الـ connection string (`postgresql://...?sslmode=require`).
3. Render: New → Web Service → اختار الريبو، والإعدادات:
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment: `NODE_ENV=production`, `TRUST_PROXY=1`, `DATABASE_URL=<من Neon>`
4. Render بيدّيك لينك زي `https://qawem.onrender.com`.

ملاحظة: الخطة المجانية في Render بتنام بعد فترة خمول، فأول فتح بعد سكون بياخد ثواني.
لو ده مش مناسب، البديل المجاني: **Koyeb** أو **Fly.io** (بيحتاج كارت للتحقق) أو **Vercel**
(بس وقتها محتاج تحوّل السيرفر لـ serverless function).

`render.yaml` موجود في الريبو، فتقدر تعمل Blueprint وتظبط كل ده تلقائي.

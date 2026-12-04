# قاوم — نسخة Cloudflare Pages

التطبيق الأصلي سيرفر Node (`server.js`). النسخة دي بتشغّل نفس المنطق على Cloudflare Pages:
`_worker.js` بياخد `/api/*` و`/verify`، والباقي ملفات ثابتة من `public/`.

- **قاعدة البيانات:** نفس Neon Postgres (مش D1). الوصول عبر واجهة SQL على HTTPS
  (`https://<host>/sql`) لأن Workers مابيفتحش TCP. مفيش أي تغيير في الجداول أو البيانات.
- **كلمات السر:** `node:crypto` scrypt زي الأصل، والهاشات القديمة بتتحقق عادي.
- **المتغيرات المطلوبة:** `DATABASE_URL` (سر)، `PUBLIC_URL` = `https://qawem-main.pages.dev`.
  اختياري: `BREVO_API_KEY` + `MAIL_FROM` لو تفعيل الإيميل اشتغل.
- **النشر:** `./build.sh` وبعدها `npx wrangler pages deploy dist --project-name qawem-main`.
- **Render:** بيفضل شغال زي ما هو؛ النسخة دي بتقرأ نفس الداتابيز فالحسابات شغالة في الاتنين.

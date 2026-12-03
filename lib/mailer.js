'use strict';

/**
 * إرسال إيميل عن طريق API على HTTPS (Brevo). مش SMTP لأن الاستضافة المجانية بتقفل بورتات SMTP.
 * مفيش BREVO_API_KEY => الميزة مقفولة والحسابات الجديدة بتتفعّل تلقائي (مفيش قفل على حد).
 * sendMail مبيرميش أي خطأ أبدًا وليه مهلة قصيرة، فمشكلة الخدمة متوقّعش التسجيل.
 */

const TIMEOUT_MS = 6000;

function config() {
  return {
    key: process.env.BREVO_API_KEY || '',
    from: process.env.MAIL_FROM || '',
    fromName: process.env.MAIL_FROM_NAME || 'قاوم',
    endpoint: process.env.BREVO_ENDPOINT || 'https://api.brevo.com/v3/smtp/email',
  };
}

function isEnabled() {
  const c = config();
  return Boolean(c.key && c.from);
}

async function sendMail({ to, subject, html, text }) {
  const c = config();
  if (!c.key || !c.from) return { ok: false, error: 'disabled' };
  try {
    const res = await fetch(c.endpoint, {
      method: 'POST',
      headers: { 'api-key': c.key, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        sender: { name: c.fromName, email: c.from },
        to: [{ email: to }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return { ok: false, error: `http_${res.status}` };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err && err.name ? err.name : 'failed' };
  }
}

const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function verificationEmail(link, name) {
  const hello = name ? `أهلاً ${name}،` : 'أهلاً،';
  const helloHtml = name ? `أهلاً ${esc(name)}،` : 'أهلاً،';
  const text = `${hello}\nدوس على اللينك ده عشان تفعّل حسابك في قاوم (صالح 24 ساعة):\n${link}\n\nلو مسجلتش إنت، تجاهل الرسالة.`;
  const html = `<div dir="rtl" style="font-family:Tahoma,Arial,sans-serif;line-height:1.8"><p>${helloHtml}</p><p>دوس على الزرار عشان تفعّل حسابك في قاوم (صالح 24 ساعة):</p><p><a href="${esc(link)}" style="background:#1f6b57;color:#fff;padding:10px 22px;border-radius:8px;text-decoration:none">فعّل حسابي</a></p><p style="color:#666;font-size:13px">لو مسجلتش إنت، تجاهل الرسالة.</p></div>`;
  return { subject: 'فعّل حسابك في قاوم', html, text };
}

module.exports = { sendMail, isEnabled, verificationEmail };

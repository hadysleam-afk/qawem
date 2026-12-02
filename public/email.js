'use strict';

/*
 * قاوم — قواعد الإيميل المشتركة بين السيرفر والواجهة (مصدر واحد للحقيقة).
 * الملف ده بيشتغل في المتصفح (window.QawemEmail) وفي Node (module.exports).
 * التحقق النهائي دايمًا على السيرفر؛ الواجهة بتستخدم نفس القواعد للرد الفوري.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.QawemEmail = api;
})(typeof self !== 'undefined' ? self : globalThis, function () {
  const MAX_EMAIL = 254; // الحد الأقصى القياسي لطول الإيميل
  const MAX_LOCAL = 64; // الحد الأقصى للجزء اللي قبل @
  const MAX_LABEL = 63; // الحد الأقصى لكل جزء من الدومين
  const LOCAL_RE = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+$/;
  const LABEL_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/;
  const TLD_RE = /^[A-Za-z]{2,24}$/;
  const MESSAGE_AR = 'اكتب إيميل صحيح بالشكل ده: name@example.com';

  /* تطبيع الإيميل: قص المسافات وتحويل لحروف صغيرة. بنسيب حرف زيادة عن الحد
     عشان الإيميل الطويل يترفض بدل ما يتقص ويبقى صح بالغلط. */
  function normalizeEmail(value) {
    return typeof value === 'string' ? value.trim().toLowerCase().slice(0, MAX_EMAIL + 1) : '';
  }

  function isValidEmail(value) {
    if (typeof value !== 'string') return false;
    const email = value.trim().toLowerCase();
    if (!email || email.length > MAX_EMAIL) return false;
    const at = email.lastIndexOf('@');
    if (at <= 0 || at !== email.indexOf('@')) return false; // @ واحدة بس ومش في الأول
    const local = email.slice(0, at);
    const domain = email.slice(at + 1);
    if (local.length > MAX_LOCAL || !LOCAL_RE.test(local)) return false;
    if (local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
    const labels = domain.split('.');
    if (labels.length < 2) return false; // لازم نقطة في الدومين
    for (const label of labels) {
      if (!label.length || label.length > MAX_LABEL || !LABEL_RE.test(label)) return false;
    }
    return TLD_RE.test(labels[labels.length - 1]);
  }

  return { isValidEmail, normalizeEmail, MESSAGE_AR, MAX_EMAIL };
});

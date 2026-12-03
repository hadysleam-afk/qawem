'use strict';

/* قاوم — service worker: يخلي التطبيق يفتح من غير نت */

const VERSION = 'qawem-v13';
const SHELL = [
  '/',
  '/styles.css?v=13',
  '/email.js?v=11',
  '/app.js?v=13',
  '/manifest.webmanifest?v=10',
  '/fonts/cairo.css',
  '/fonts/cairo-arabic-400.woff2',
  '/fonts/cairo-arabic-600.woff2',
  '/fonts/cairo-arabic-700.woff2',
  '/fonts/cairo-arabic-800.woff2',
  '/icons/logo-192.png',
  '/icons/logo-512.png',
  '/icons/logo-mark.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return; // الشبكة بس
  if (url.pathname.startsWith('/sounds/')) return; // الصوت شبكة مباشرة (فايرفوكس بيرفض الميديا من الـ SW)

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (url.pathname === '/' && response.ok) {
            const copy = response.clone();
            caches.open(VERSION).then((cache) => cache.put('/', copy)).catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match('/').then((cached) => cached || caches.match('/index.html')))
    );
    return;
  }

  /* شبكة أولًا عشان أي تحديث يوصل فورًا، والكاش للأوفلاين بس */
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put(request, copy)).catch(() => {});
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});

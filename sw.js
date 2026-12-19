/*
 * sw.js — 羽球管理 PWA Service Worker
 *
 * 策略：
 *  - HTML 頁面：network-first（先問網路，離線才用快取）
 *      每次打開自動拿最新版，不用清快取。
 *  - 靜態資源（JS/CSS/icons/manifest）：cache-first
 *  - 後端 API：不進快取，直接走網路。
 */

const VERSION = 'v2';
const CACHE_NAME = 'badminton-pwa-' + VERSION;

const PRECACHE = [
  './',
  './index.html',
  './player.html',
  './checkin.html',
  './admin.html',
  './play.html',
  './store.html',
  './ranks.html',
  './app.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(
        PRECACHE.map(function (url) {
          return cache.add(url).catch(function () {});
        })
      );
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.filter(function (k) { return k !== CACHE_NAME; })
            .map(function (k) { return caches.delete(k); })
      );
    }).then(function () { return self.clients.claim(); })
  );
});

function isBackend(url) {
  return url.indexOf('script.google.com') !== -1 ||
         url.indexOf('googleusercontent.com') !== -1;
}

function isHTML(req) {
  return req.mode === 'navigate' ||
         req.destination === 'document' ||
         /\.html?(\?|$)/i.test(req.url) ||
         req.url.endsWith('/');
}

self.addEventListener('fetch', function (event) {
  const req = event.request;

  if (req.method !== 'GET') return;

  const url = req.url;

  if (isBackend(url)) return;

  const sameOrigin = url.startsWith(self.location.origin);

  // HTML：network-first
  if (isHTML(req)) {
    event.respondWith(
      fetch(req).then(function (resp) {
        if (sameOrigin && resp && resp.status === 200) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
        }
        return resp;
      }).catch(function () {
        return caches.match(req).then(function (cached) {
          return cached || caches.match('./index.html');
        });
      })
    );
    return;
  }

  // 其他靜態資源：cache-first
  event.respondWith(
    caches.match(req).then(function (cached) {
      if (cached) return cached;

      return fetch(req).then(function (resp) {
        if (sameOrigin && resp && resp.status === 200 &&
            (url.indexOf('/icons/') !== -1 ||
             /\.(js|css|png|jpg|jpeg|svg|webp|json|ico|woff2?)$/i.test(url))) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
        }
        return resp;
      }).catch(function () {
        return Response.error();
      });
    })
  );
});

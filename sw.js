/*
 * sw.js — 羽球管理 PWA Service Worker
 *
 * 策略：
 *  - 靜態資源（HTML/CSS/JS/icons/manifest）：cache-first
 *      先讀快取，沒有再上網抓並存入快取。離線時直接用快取版本。
 *  - 後端 API（Apps Script 的 /exec 與所有 POST）：不進快取，直接走網路。
 *      資料必須即時，離線時由 app.js 顯示離線提示。
 *
 * 更新方式：改動靜態檔後，把下面的 VERSION 數字 +1，
 *          下次開站會自動抓新版並清掉舊快取。
 */

const VERSION = 'v1';
const CACHE_NAME = 'badminton-pwa-' + VERSION;

// 安裝時先預存這些「骨架」檔案，讓離線第一次也能開
const PRECACHE = [
  './',
  './index.html',
  './checkin.html',
  './admin.html',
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
      // 逐個加入，某個檔不存在（ex: 還沒放 checkin.html）也不會让整个安裝失敗
      return Promise.all(
        PRECACHE.map(function (url) {
          return cache.add(url).catch(function () { /* 忽略缺檔 */ });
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

// 判斷是不是後端 API 呼叫（這些一律不進快取）
function isBackend(url) {
  return url.indexOf('script.google.com') !== -1 ||
         url.indexOf('googleusercontent.com') !== -1;
}

self.addEventListener('fetch', function (event) {
  const req = event.request;

  // 只處理 GET；POST（所有 callBackend）直接放行走網路
  if (req.method !== 'GET') return;

  const url = req.url;

  // 後端 API：不攔截，讓它走網路（即時資料）
  if (isBackend(url)) return;

  // 只快取同站（GitHub Pages 自己）的資源
  const sameOrigin = url.startsWith(self.location.origin);

  event.respondWith(
    caches.match(req, { ignoreSearch: false }).then(function (cached) {
      if (cached) return cached; // cache-first：命中就直接回

      return fetch(req).then(function (resp) {
        // 成功且是同站靜態資源，才存入快取
        if (sameOrigin && resp && resp.status === 200 &&
            (url.indexOf('/icons/') !== -1 ||
             /\.(html?|js|css|png|jpg|jpeg|svg|webp|json|ico|woff2?)$/i.test(url) ||
             url.endsWith('/'))) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); });
        }
        return resp;
      }).catch(function () {
        // 離線且快取也沒有：回退到已快取的 index（SPA 式退路）
        if (req.mode === 'navigate') {
          return caches.match('./index.html');
        }
        return Response.error();
      });
    })
  );
});

/* ==========================================================================
   Service worker — makes "close your Wi-Fi and it still works" literal.

   Bump CACHE_VERSION on every deploy that changes any file in PRECACHE.
   A new version installs quietly; the page then offers a Reload instead of
   swapping the code under a running session. Old caches are dropped on
   activate, so storage never grows past one copy of the app.
   ========================================================================== */
'use strict';

var CACHE_VERSION = 'v21';
var CACHE_PREFIX = 'qr-offline-';
var CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;

var PRECACHE = [
  './',
  './index.html',
  /* landing:start — removed from the copy that ships inside the APK */
  './app.html',
  './privacy.html',
  './landing.css',
  './landing.js',
  /* landing:end */
  './style.css',
  './manifest.webmanifest',
  './js/app.js',
  './js/qr.js',
  './js/scanner.js',
  './js/store.js',
  './js/native.js',
  './jsqr.js',
  './zxing.min.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/orion-badge.png',
  './icons/apk-badge.png'
];

/* Without the shell there is nothing to serve offline, so those two are fatal;
   an icon that fails to cache is not worth failing the whole install over. */
var REQUIRED = ['./index.html', './js/app.js'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return Promise.all(PRECACHE.map(function (url) {
        /* cache: 'reload' skips the HTTP cache, so a fresh deploy is picked up
           even though Surge asks clients to revalidate. */
        return fetch(new Request(url, { cache: 'reload' }))
          .then(function (response) {
            if (!response || !response.ok) throw new Error('precache failed: ' + url);
            return cache.put(url, response);
          })
          .catch(function (error) {
            if (REQUIRED.indexOf(url) !== -1) throw error;
          });
      }));
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          if (key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE_NAME) {
            return caches.delete(key);
          }
        }));
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

/* The page decides when to take the update, so a scan in progress is never
   interrupted by new code. */
self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

/* The shell that was asked for, from cache. A navigation to /app.html must not
   answer with the landing page, and the landing page must not answer with the
   app. When the requested page was never cached, index.html is the fallback. */
function cachedShell(request) {
  return caches.match(request, { ignoreSearch: true })
    .then(function (hit) {
      return hit || caches.match('./index.html', { ignoreSearch: true });
    })
    .then(function (hit) {
      return hit || caches.match('./');
    });
}

/* Markup and code change together on every deploy. Serving them cache-first
   let a fresh index.html run against an old app.js — new switches that saved
   nothing because their listeners were never in the cached script. Code is
   therefore revalidated on each load, with the cached copy as the offline
   fallback. Icons stay cache-first; they never change under the same name. */
var CODE_RE = /\.(?:html|js|css|webmanifest)$/i;

function cachedAsset(request) {
  return caches.match(request, { ignoreSearch: true });
}

function offlineResponse() {
  return new Response('', { status: 504, statusText: 'Offline' });
}

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET') return;

  var url;
  try {
    url = new URL(request.url);
  } catch (e) {
    return;
  }

  /* Only our own files. Search, links and anything else must go straight to
     the network, untouched. */
  if (url.origin !== self.location.origin) return;

  /* Downloads are large and get replaced under the same name, so they must
     never come from the cache — a re-released APK would otherwise never reach
     a returning visitor. Let the browser handle them normally. */
  if (url.pathname.indexOf('/downloads/') === 0) return;

  if (request.mode === 'navigate') {
    /* Network first: a deploy is picked up on the next load. Offline — or when
       the host answers with an error page — the cached shell answers instead,
       so the app still boots. */
    event.respondWith(
      fetch(new Request(request, { cache: 'no-cache' }))
        .then(function (response) {
          if (response && response.ok) {
            var copy = response.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(request, copy);
            });
            return response;
          }
          return cachedShell(request);
        })
        .catch(function () {
          return cachedShell(request);
        })
    );
    return;
  }

  if (CODE_RE.test(url.pathname)) {
    event.respondWith(
      fetch(new Request(request, { cache: 'no-cache' }))
        .then(function (response) {
          if (response && response.ok && response.type === 'basic') {
            var copy = response.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(request, copy);
            });
            return response;
          }
          return cachedAsset(request).then(function (hit) {
            return hit || offlineResponse();
          });
        })
        .catch(function () {
          return cachedAsset(request).then(function (hit) {
            return hit || offlineResponse();
          });
        })
    );
    return;
  }

  event.respondWith(
    cachedAsset(request).then(function (hit) {
      if (hit) return hit;

      return fetch(request)
        .then(function (response) {
          if (response && response.ok && response.type === 'basic') {
            var copy = response.clone();
            caches.open(CACHE_NAME).then(function (cache) {
              cache.put(request, copy);
            });
          }
          return response;
        })
        .catch(offlineResponse);
    })
  );
});

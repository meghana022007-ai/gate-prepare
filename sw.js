'use strict';

// Bump CACHE_VERSION whenever static assets change so clients refresh cleanly.
// Updating this service worker ONLY replaces Cache Storage entries prefixed with
// "gevora-planner-" and never touches localStorage student progress.
const CACHE_VERSION = 'v1.0.0';
const CACHE_PREFIX = 'gevora-planner-';
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './plan-data.js',
  './study-planner.pdf',
  './manifest.webmanifest',
  './favicon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
];

const IMMUTABLE_PATTERN = /\.(?:png|jpg|jpeg|svg|webp|ico|pdf)$/i;

function isCacheable(response) {
  return response && response.ok && response.status === 200 && response.type === 'basic';
}

function getScopePath() {
  try {
    return new URL(self.registration.scope).pathname;
  } catch {
    return '/';
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.all(
          PRECACHE_ASSETS.map(async (assetUrl) => {
            const req = new Request(assetUrl, { cache: 'reload' });
            const res = await fetch(req);
            if (!res.ok) {
              throw new Error(`Failed to precache ${assetUrl}: ${res.status}`);
            }
            await cache.put(assetUrl, res);
          })
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

async function handleRangeRequest(request) {
  const cached = await caches.match(request, { ignoreSearch: true });
  if (!cached) {
    return fetch(request);
  }

  const rangeHeader = request.headers.get('range');
  const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader || '');
  if (!match) {
    return cached;
  }

  const buffer = await cached.arrayBuffer();
  const total = buffer.byteLength;
  const start = match[1] ? Number.parseInt(match[1], 10) : 0;
  const end = match[2] ? Math.min(Number.parseInt(match[2], 10), total - 1) : total - 1;

  if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': `bytes */${total}` },
    });
  }

  const slice = buffer.slice(start, end + 1);
  const headers = new Headers(cached.headers);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Content-Range', `bytes ${start}-${end}/${total}`);
  headers.set('Content-Length', String(slice.byteLength));
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/octet-stream');
  }

  return new Response(slice, {
    status: 206,
    statusText: 'Partial Content',
    headers,
  });
}

async function handleNavigation(request, event) {
  const cache = await caches.open(CACHE_NAME);
  const cached =
    (await cache.match(request, { ignoreSearch: true })) ||
    (await cache.match('./index.html')) ||
    (await cache.match('./'));

  const networkPromise = fetch(request)
    .then((response) => {
      if (isCacheable(response)) {
        const clone1 = response.clone();
        const clone2 = response.clone();
        cache.put('./index.html', clone1);
        cache.put('./', clone2);
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    event.waitUntil(networkPromise);
    return cached;
  }

  const fresh = await networkPromise;
  if (fresh) {
    return fresh;
  }

  return new Response('Offline. Open Gevora Study Planner once while online to cache it.', {
    status: 503,
    statusText: 'Service Unavailable',
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

async function handleCacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) {
    return cached;
  }

  const response = await fetch(request);
  if (isCacheable(response)) {
    cache.put(request, response.clone());
  }
  return response;
}

async function handleStaleWhileRevalidate(request, event) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request, { ignoreSearch: true });

  const networkPromise = fetch(request)
    .then((response) => {
      if (isCacheable(response)) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    event.waitUntil(networkPromise);
    return cached;
  }

  const fresh = await networkPromise;
  if (fresh) {
    return fresh;
  }

  return new Response('Offline', {
    status: 503,
    statusText: 'Service Unavailable',
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const scopePath = getScopePath();
  if (!url.pathname.startsWith(scopePath)) return;

  if (request.headers.has('range')) {
    event.respondWith(handleRangeRequest(request));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(handleNavigation(request, event));
    return;
  }

  if (IMMUTABLE_PATTERN.test(url.pathname)) {
    event.respondWith(handleCacheFirst(request));
    return;
  }

  event.respondWith(handleStaleWhileRevalidate(request, event));
});

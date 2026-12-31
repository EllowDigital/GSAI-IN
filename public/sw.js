const SW_VERSION = '2.7.0';
const RUNTIME_CACHE = `gsai-runtime-${SW_VERSION}`;
const STATIC_CACHE = `gsai-static-${SW_VERSION}`;
const CACHE_PREFIX = 'gsai-';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(
            (key) =>
              key.startsWith(CACHE_PREFIX) &&
              key !== RUNTIME_CACHE &&
              key !== STATIC_CACHE
          )
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('push', (event) => {
  let payload = {};

  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {
      title: 'Ghatak Sports Academy India Update',
      body: event.data ? event.data.text() : 'You have a new notification.',
    };
  }

  if (!payload || typeof payload !== 'object') payload = {};
  const title = payload.title || 'Ghatak Sports Academy India Notification';
  const options = {
    body: payload.body || 'You have a new update.',
    icon: payload.icon || '/icons/android-chrome-192x192.png',
    badge: payload.badge || '/icons/favicon-32x32.png',
    tag: payload.tag || `gsai-${Date.now()}`,
    data: {
      url: payload.url || '/',
      scope: payload.scope || 'public',
    },
    renotify: Boolean(payload.renotify),
    requireInteraction: Boolean(payload.requireInteraction),
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetUrl =
    event.notification?.data?.url &&
    typeof event.notification.data.url === 'string'
      ? event.notification.data.url
      : '/';

  event.waitUntil(
    (async () => {
      const clientsList = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      let absoluteTarget = self.location.origin + '/';
      try {
        const target = new URL(targetUrl, self.location.origin);
        if (
          target.origin === self.location.origin &&
          !target.username &&
          !target.password &&
          /^https?:$/.test(target.protocol)
        )
          absoluteTarget = target.href;
      } catch {
        /* Invalid links open the academy homepage. */
      }

      for (const client of clientsList) {
        if (client.url === absoluteTarget && 'focus' in client) {
          await client.focus();
          return;
        }
      }

      if (self.clients.openWindow) {
        await self.clients.openWindow(absoluteTarget);
      }
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);

  if (request.method !== 'GET') return;
  if (
    requestUrl.port === '8097' ||
    requestUrl.hostname.endsWith('chrome-extension')
  )
    return;

  if (requestUrl.hostname === 'illustrations.shadcn.com') {
    const fileName = requestUrl.pathname.split('/').pop();
    if (fileName) {
      const localUrl = new URL(
        `/assets/illustrations/${fileName}`,
        self.location.origin
      );
      event.respondWith(fetch(localUrl.href));
      return;
    }
  }

  // Discovery documents must never receive a cached app shell or the offline HTML page.
  if (
    requestUrl.origin !== self.location.origin ||
    requestUrl.pathname.startsWith('/.well-known/')
  )
    return;

  const isDocument = request.mode === 'navigate';
  const isStaticAsset =
    /\.(?:js|css|woff2?|ttf|png|jpg|jpeg|webp|svg|ico)$/i.test(
      requestUrl.pathname
    );
  if (
    request.headers.has('authorization') ||
    request.headers.has('range') ||
    /^\/(?:rest|auth|functions|api|storage)\//.test(requestUrl.pathname)
  )
    return;

  if (isDocument) {
    // Cache the public shell only. Portal, sign-in and callback URLs may contain private data.
    const publicPage =
      !requestUrl.search &&
      !/^\/(?:blog|event|news)\//.test(requestUrl.pathname) &&
      !/^\/(?:admin|student|cms)(?:\/|$)/.test(requestUrl.pathname);
    const network = fetch(request);
    if (publicPage)
      event.waitUntil(
        network
          .then((response) => {
            if (
              !response.ok ||
              response.redirected ||
              !response.headers.get('content-type')?.includes('text/html') ||
              /no-store|private/.test(
                response.headers.get('cache-control') || ''
              )
            )
              return;
            const copy = response.clone();
            return caches
              .open(RUNTIME_CACHE)
              .then((cache) => cache.put(requestUrl.pathname, copy));
          })
          .catch(() => {})
      );
    event.respondWith(
      network.catch(async () => {
        const cached =
          publicPage &&
          (await caches.match(requestUrl.pathname).catch(() => null));
        return (
          cached ||
          new Response(
            '<!doctype html><html lang="en-IN"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ghatak Sports Academy India offline</title><main style="margin:12vh auto;padding:24px;max-width:28rem;font:1rem system-ui;color:#0f172a"><strong>Ghatak Sports Academy India</strong><h1>You are offline</h1><p>Reconnect to access the academy and your account.</p><a href="">Try again</a></main></html>',
            {
              status: 503,
              headers: { 'Content-Type': 'text/html; charset=utf-8' },
            }
          )
        );
      })
    );
    return;
  }

  // Vite gives each build artifact a content hash. A cache hit needs no network revalidation.
  if (
    isStaticAsset &&
    /^\/assets\/[^/]+-[a-zA-Z0-9_-]{8,}\.(?:js|css|woff2?)$/.test(
      requestUrl.pathname
    ) &&
    !requestUrl.search
  ) {
    const lookup = caches.open(STATIC_CACHE).catch(() => null);
    const result = lookup.then(async (cache) => {
      const cached = await cache?.match(request).catch(() => null);
      if (cached) return { response: cached };
      const response = await fetch(request);
      if (
        !response.ok ||
        response.redirected ||
        response.headers.get('content-type')?.includes('text/html') ||
        /no-store|private/.test(response.headers.get('cache-control') || '')
      )
        return { response };
      return { response, save: cache?.put(request, response.clone()) };
    });
    event.respondWith(result.then(({ response }) => response));
    event.waitUntil(result.then(({ save }) => save).catch(() => {}));
  }
});

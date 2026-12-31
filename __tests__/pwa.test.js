import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it, vi } from 'vitest';

it('keeps each app launch URL in scope and declares actual PNG dimensions', () => {
  const ids = new Set();
  for (const name of [
    'manifest',
    'manifest-admin',
    'manifest-student',
    'manifest-cms',
  ]) {
    const manifest = JSON.parse(
      readFileSync('public/' + name + '.webmanifest', 'utf8')
    );
    expect(manifest.start_url.startsWith(manifest.scope)).toBe(true);
    expect(ids.has(manifest.id)).toBe(false);
    ids.add(manifest.id);
    for (const icon of manifest.icons) {
      const png = readFileSync('public' + icon.src);
      expect(png.readUInt32BE(16) + 'x' + png.readUInt32BE(20)).toBe(
        icon.sizes
      );
    }
  }
});

function setupWorker() {
  const events = {},
    origin = 'https://example.test';
  const self = {
    location: { origin },
    clients: { matchAll: async () => [], openWindow: vi.fn() },
    addEventListener: (name, fn) => {
      events[name] = fn;
    },
  };
  const saved = new Map(),
    cache = {
      match: async (key) => saved.get(key.url || key)?.clone(),
      put: async (key, response) => saved.set(key.url || key, response),
    };
  const caches = { open: async () => cache, match: cache.match };
  const fetch = vi.fn(
    async (request) =>
      new Response('ok', {
        headers: {
          'content-type':
            request.mode === 'navigate' ? 'text/html' : 'text/javascript',
        },
      })
  );
  runInNewContext(readFileSync('public/sw.js', 'utf8'), {
    self,
    caches,
    URL,
    Response,
    fetch,
  });
  async function fetchPath(path, mode = 'navigate') {
    let result;
    const jobs = [];
    events.fetch({
      request: {
        url: origin + path,
        method: 'GET',
        mode,
        headers: new Headers(),
      },
      respondWith: (r) => {
        result = r;
      },
      waitUntil: (r) => jobs.push(r),
    });
    await Promise.all(jobs);
    return result;
  }
  return { self, origin, saved, events, fetch, fetchPath };
}

it('serves cached build assets and keeps portal and callback responses out of the public cache', async () => {
  const { fetchPath, fetch, saved } = setupWorker();
  await fetchPath('/assets/index-BQcokFnS.js', 'cors');
  await fetchPath('/assets/index-BQcokFnS.js', 'cors');
  expect(fetch).toHaveBeenCalledTimes(1);
  for (const path of [
    '/cms/login',
    '/admin/dashboard',
    '/student/dashboard',
    '/?code=sample',
  ])
    await fetchPath(path);
  expect(saved.size).toBe(1);
  await fetchPath('/');
  expect(saved.size).toBe(2);
  fetch.mockRejectedValue(new Error('offline'));
  expect((await fetchPath('/student/login')).status).toBe(503);
  expect((await fetchPath('/')).status).toBe(200);
});

it('leaves discovery requests to the network even for direct browser navigation', async () => {
  const { fetchPath, fetch, saved } = setupWorker();
  for (const file of ['ard.json', 'ai-catalog.json']) {
    for (const mode of ['navigate', 'cors']) {
      expect(await fetchPath('/.well-known/' + file, mode)).toBeUndefined();
    }
  }
  expect(fetch).not.toHaveBeenCalled();
  expect(saved.size).toBe(0);
});

it('limits notification navigation to the academy origin', async () => {
  const { events, self, origin } = setupWorker();
  for (const url of ['https://outside.test', '/student/dashboard?tab=events']) {
    let job;
    events.notificationclick({
      notification: { close() {}, data: { url } },
      waitUntil: (r) => {
        job = r;
      },
    });
    await job;
    expect(self.clients.openWindow).toHaveBeenLastCalledWith(
      origin + (url.startsWith('/') ? url : '/')
    );
  }
});

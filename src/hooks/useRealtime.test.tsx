// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, expect, it, vi } from 'vitest';
import { useRealtime } from './useRealtime';

vi.mock('./useToast', () => ({ toast: { info: vi.fn() } }));
function mount(admin: boolean) {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const callbacks = new Map<string, (payload: { eventType: string }) => void>();
  const channel = {
    on: vi.fn((_: string, { table }: { table: string }, fn) => {
      callbacks.set(table, fn);
      return channel;
    }),
    subscribe: vi.fn(),
  };
  const api = { channel: vi.fn(() => channel), removeChannel: vi.fn() };
  const query = new QueryClient();
  const invalidate = vi.spyOn(query, 'invalidateQueries');
  function Screen() {
    useRealtime(
      admin,
      (p) => p === 'blogs.read',
      api as unknown as Parameters<typeof useRealtime>[2]
    );
    return null;
  }
  const root = createRoot(document.createElement('div'));
  act(() =>
    root.render(
      <QueryClientProvider client={query}>
        <Screen />
      </QueryClientProvider>
    )
  );
  return {
    callbacks,
    channel,
    api,
    query,
    invalidate,
    close: () => {
      act(() => root.unmount());
      query.clear();
    },
  };
}
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
it('only subscribes editors to permitted content and cancels pending refreshes', () => {
  const app = mount(false);
  expect([...app.callbacks.keys()]).toEqual(['blogs']);
  app.callbacks.get('blogs')({ eventType: 'UPDATE' });
  app.close();
  vi.advanceTimersByTime(500);
  expect(app.invalidate).not.toHaveBeenCalled();
  expect(app.api.removeChannel).toHaveBeenCalledTimes(1);
});
it('shares one admin channel and batches inserts without seeding partial lists', () => {
  const app = mount(true);
  expect(app.api.channel).toHaveBeenCalledTimes(1);
  expect(app.channel.subscribe).toHaveBeenCalledTimes(1);
  for (let i = 0; i < 3; i++)
    app.callbacks.get('enrollment_requests')({ eventType: 'INSERT' });
  vi.advanceTimersByTime(400);
  expect(app.query.getQueryData(['enrollment-requests'])).toBeUndefined();
  expect(app.invalidate.mock.calls.map(([filter]) => filter.queryKey)).toEqual([
    ['enrollment-requests'],
    ['admin-notification-counts'],
    ['dashboard-analytics', 'activity'],
  ]);
  app.close();
});
it('catches up once on reconnect and stops polling', () => {
  const app = mount(false);
  const status = app.channel.subscribe.mock.calls[0][0];
  status('CHANNEL_ERROR');
  status('SUBSCRIBED');
  vi.advanceTimersByTime(121000);
  expect(app.invalidate).toHaveBeenCalledTimes(1);
  app.close();
});

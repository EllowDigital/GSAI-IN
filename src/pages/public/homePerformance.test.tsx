// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { HelmetProvider } from 'react-helmet-async';
import HomePageWrapper from './HomePageWrapper';
import { usePublicList } from '@/hooks/usePublicContent';

const api = vi.hoisted(() => ({
  auth: {
    onAuthStateChange: vi.fn(() => ({
      data: { subscription: { unsubscribe: vi.fn() } },
    })),
    getSession: vi.fn(),
  },
  from: vi.fn(),
  channel: vi.fn(),
  removeChannel: vi.fn(),
}));
vi.mock('@/services/supabase/client', () => ({ supabase: api }));
vi.mock('@/services/supabase/constants', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/services/supabase/constants')>()),
  IS_SUPABASE_CONFIGURED: true,
}));
let root: ReturnType<typeof createRoot>;
let client: QueryClient;
let container: HTMLDivElement;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  client = new QueryClient();
});
afterEach(() => {
  act(() => root.unmount());
  client.clear();
  container.remove();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});
it('renders the public home page without auth redirects, prop warnings or below-fold reads', async () => {
  const errors = vi.spyOn(console, 'error');
  await act(async () =>
    root.render(
      <HelmetProvider>
        <MemoryRouter>
          <HomePageWrapper />
        </MemoryRouter>
      </HelmetProvider>
    )
  );
  expect(
    container.querySelector('#hero img')?.getAttribute('fetchpriority')
  ).toBe('high');
  expect(errors.mock.calls.flat().join(' ')).not.toMatch(/fetchpriority/i);
  expect(container.querySelector('video')?.getAttribute('preload')).toBe(
    'none'
  );
  expect(api.auth.getSession).not.toHaveBeenCalled();
  expect(api.auth.onAuthStateChange).not.toHaveBeenCalled();
  expect(api.from).not.toHaveBeenCalled();
});
it('reuses fresh listings, keeps one live subscription through rerenders and batches changes', async () => {
  let change!: () => void;
  api.channel.mockImplementation(() => ({
    on(_event: string, _filter: unknown, fn: () => void) {
      change = fn;
      return this;
    },
    subscribe() {
      return this;
    },
  }));
  const read = vi.fn(async () => ['first', 'second', 'third']);
  function List({ limit }: { limit?: number }) {
    const { data } = usePublicList('news', read, limit);
    return <div>{data?.join(',')}</div>;
  }
  const show = (limit?: number) =>
    act(async () =>
      root.render(
        <QueryClientProvider client={client}>
          <List limit={limit} />
        </QueryClientProvider>
      )
    );
  await show();
  await show(2);
  await show(2);
  expect(container.textContent).toBe('first,second');
  expect(read).toHaveBeenCalledTimes(1);
  expect(api.channel).toHaveBeenCalledTimes(1);
  await act(async () => {
    change();
    change();
    change();
    await new Promise((resolve) => setTimeout(resolve, 370));
  });
  expect(read).toHaveBeenCalledTimes(2);
  await act(async () => root.render(null));
  expect(api.removeChannel).toHaveBeenCalledTimes(1);
});
it('does not treat six preview cards as the full listing', async () => {
  const read = vi.fn(async (size?: number) =>
    Array.from({ length: size ?? 8 }, (_, i) => i)
  );
  api.channel.mockImplementation(() => ({
    on() {
      return this;
    },
    subscribe() {
      return this;
    },
  }));
  function List({ limit }: { limit?: number }) {
    usePublicList('events', read, limit);
    return null;
  }
  for (const limit of [6, 6, undefined]) {
    await act(async () =>
      root.render(
        <QueryClientProvider client={client}>
          <List limit={limit} />
        </QueryClientProvider>
      )
    );
  }
  expect(read.mock.calls.map(([size]) => size)).toEqual([6, undefined]);
});

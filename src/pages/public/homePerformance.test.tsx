// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from '@tanstack/react-query';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { it, expect, vi, beforeEach, afterEach } from 'vitest';
import { HelmetProvider } from 'react-helmet-async';
import LocationLucknowPage from './LocationLucknowPage';
import { programs } from '@/constants/programsData';
import HomePageWrapper from './HomePageWrapper';
import {
  usePublicEvent,
  usePublicNews,
  usePublicList,
  useEventsQuery,
  useNewsQuery,
  useGalleryQuery,
  useBlogsQuery,
  publicBlog,
} from '@/hooks/usePublicContent';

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

it('loads public lists and details with SDK builders that do not expose retry', async () => {
  api.channel.mockImplementation(() => ({
    on() {
      return this;
    },
    subscribe() {
      return this;
    },
  }));
  api.from.mockImplementation(() => {
    let single = false;
    const builder = {
      select() {
        return this;
      },
      order() {
        return this;
      },
      limit() {
        return this;
      },
      ilike() {
        return this;
      },
      lte() {
        return this;
      },
      eq() {
        return this;
      },
      abortSignal() {
        return this;
      },
      maybeSingle() {
        single = true;
        return this;
      },
      then(resolve: (value: unknown) => unknown) {
        return Promise.resolve({
          data: single
            ? { id: 'detail', title: 'Loaded' }
            : [{ id: 'list', title: 'Loaded' }],
          error: null,
        }).then(resolve);
      },
    };
    return builder;
  });
  function Reads() {
    const results = [
      useEventsQuery(),
      useNewsQuery(),
      useGalleryQuery(),
      useBlogsQuery(),
      usePublicEvent('detail'),
      usePublicNews('detail'),
      useQuery(publicBlog('detail')),
    ];
    return (
      <p>
        {results.every((result) => result.isSuccess)
          ? 'All reads loaded'
          : 'Pending'}
      </p>
    );
  }
  await act(async () =>
    root.render(
      <QueryClientProvider client={client}>
        <Reads />
      </QueryClientProvider>
    )
  );
  await act(async () => {
    await vi.waitFor(() => expect(client.isFetching()).toBe(0));
  });
  expect(container.textContent).toBe('All reads loaded');
  expect(api.from).toHaveBeenCalledTimes(7);
});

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
  expect(container.querySelector('#about-academy')).toBeNull();
  expect(container.querySelectorAll('#programs li a')).toHaveLength(
    programs.length
  );
  expect(
    container.querySelectorAll('.training-story .story-frame')
  ).toHaveLength(3);
  expect(container.querySelector('.training-story img')).toBeNull();
  expect(container.querySelector('.academy-life')).toBeNull();
  expect(container.querySelector('.training-film-screen')).toBeNull();
  expect(container.querySelector('.first-session-story')).toBeNull();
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

it('keeps old Lucknow training guide links usable off the home page', async () => {
  await act(async () =>
    root.render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/#about-academy']}>
          <Routes>
            <Route path="/" element={<HomePageWrapper />} />
            <Route
              path="/locations/lucknow"
              element={<LocationLucknowPage />}
            />
          </Routes>
        </MemoryRouter>
      </HelmetProvider>
    )
  );
  expect(container.querySelector('#about-academy')).toBeTruthy();
  expect(
    container.querySelectorAll('#about-academy details summary')
  ).toHaveLength(9);
  expect(container.querySelector('#hero')).toBeNull();
});
it('uses fresh public rows for news and event details without renewing their timestamps', async () => {
  const updatedAt = Date.now() - 12000;
  for (const table of ['events', 'news'])
    client.setQueryData(
      [table, 'public', 'all'],
      [{ id: 'first', title: table }],
      { updatedAt }
    );
  function Detail() {
    const event = usePublicEvent('first');
    const news = usePublicNews('first');
    return (
      <p>
        {event.data?.title} {news.data?.title}
      </p>
    );
  }
  await act(async () =>
    root.render(
      <QueryClientProvider client={client}>
        <Detail />
      </QueryClientProvider>
    )
  );
  expect(container.textContent).toBe('events news');
  expect(api.from).not.toHaveBeenCalled();
  expect(
    client.getQueryState(['events', 'public', 'detail', 'first'])?.dataUpdatedAt
  ).toBe(updatedAt);
});

it('renders distant chapters only when they approach the viewport and disconnects on unmount', async () => {
  const callbacks = new Map<Element, IntersectionObserverCallback>();
  const targets = new Set<Element>();
  const disconnect = vi.fn();
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      private observed = new Set<Element>();
      constructor(private callback: IntersectionObserverCallback) {}
      observe(target: Element) {
        this.observed.add(target);
        targets.add(target);
        callbacks.set(target, this.callback);
      }
      unobserve(target: Element) {
        targets.delete(target);
      }
      disconnect() {
        this.observed.forEach((target) => targets.delete(target));
        this.observed.clear();
        disconnect();
      }
    }
  );
  await act(async () =>
    root.render(
      <HelmetProvider>
        <MemoryRouter>
          <HomePageWrapper />
        </MemoryRouter>
      </HelmetProvider>
    )
  );
  expect(container.querySelector('.academy-life')).toBeNull();
  const life = container.querySelector('[data-section="academy-life"]')!;
  const film = container.querySelector('[data-section="training-film"]')!;
  expect(targets.has(life)).toBe(true);
  await act(async () => {
    callbacks.get(life)!(
      [{ target: life, isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver
    );
    await import('@/components/home/AcademyLife');
  });
  await vi.waitFor(async () => {
    await act(async () => {});
    expect(container.querySelector('.academy-life')).not.toBeNull();
  });
  expect(targets.has(life)).toBe(false);
  expect(container.querySelector('.training-film-screen')).toBeNull();
  await act(async () => {
    callbacks.get(film)!(
      [{ target: film, isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver
    );
    await import('@/components/home/TrainingFilm');
  });
  await vi.waitFor(async () => {
    await act(async () => {});
    expect(
      container.querySelector('.training-film-screen video')
    ).not.toBeNull();
  });
  expect(
    container
      .querySelector('.training-film-screen video')
      ?.getAttribute('preload')
  ).toBe('none');
  expect(container.querySelector('.first-session-story')).toBeNull();
  await act(async () => root.render(null));
  expect(targets.size).toBe(0);
  expect(disconnect).toHaveBeenCalled();
});

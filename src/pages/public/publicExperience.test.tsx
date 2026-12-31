// @vitest-environment jsdom
import { act, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, afterEach, it, expect, vi } from 'vitest';
import { UpdateGrid, UpdateCard } from '@/components/public/UpdateCards';
import { SmartImage } from '@/components/ui/smart-image';
import { eventDates, publicDate } from '@/utils/publicDate';
import AllProgramsPage from './AllProgramsPage';
import EnrollPage from './EnrollPage';
import { programs } from '@/constants/programsData';
import { supabase } from '@/services/supabase/client';

vi.mock('@/hooks/useDisciplines', () => ({
  useDisciplines: () => ({
    disciplineOptions: [{ label: 'Karate', value: 'Karate' }],
  }),
}));
vi.mock('@/services/supabase/client', () => ({ supabase: { from: vi.fn() } }));

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

async function show(page: ReactNode) {
  await act(async () =>
    root.render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/enroll?program=Karate']}>
          {page}
        </MemoryRouter>
      </HelmetProvider>
    )
  );
}

it('filters the catalog, clears an empty result and keeps enrollment links attached to the right program', async () => {
  await show(<AllProgramsPage />);
  const search = host.querySelector<HTMLInputElement>('input[type=search]')!;
  const type = (s: string) =>
    act(() => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value'
      )!.set!.call(search, s);
      search.dispatchEvent(new Event('input', { bubbles: true }));
    });
  type('  KARATE ');
  expect(host.querySelectorAll('article')).toHaveLength(1);
  expect(
    host
      .querySelector('article a[aria-label="Enroll in Karate"]')
      ?.getAttribute('href')
  ).toBe('/enroll?program=Karate');
  type('missing');
  const clear = Array.from(host.querySelectorAll('button')).find((b) =>
    b.textContent?.includes('Clear filters')
  );
  act(() => clear!.click());
  expect(host.querySelectorAll('article')).toHaveLength(programs.length);
});

it('limits the comparison to three and enables the remaining programs when one is removed', async () => {
  await show(<AllProgramsPage />);
  const buttons = host.querySelectorAll<HTMLButtonElement>('article button');
  for (let i = 0; i < 3; i++) act(() => buttons[i].click());
  expect(
    host.querySelectorAll('article button[aria-pressed=true]')
  ).toHaveLength(3);
  expect(buttons[3].disabled).toBe(true);
  act(() => buttons[1].click());
  expect(buttons[3].disabled).toBe(false);
});

it('keeps a blank admission step open and moves focus to the first invalid control', async () => {
  await show(<EnrollPage />);
  const next = Array.from(host.querySelectorAll('button')).find((b) =>
    b.textContent?.includes('Continue to parent details')
  );
  await act(async () => next!.click());
  await vi.waitFor(() =>
    expect(document.activeElement?.id).toBe('enroll-studentName')
  );
  expect(
    host.querySelector('#enroll-studentName')?.getAttribute('aria-describedby')
  ).toBe('error-studentName');
  expect(host.querySelector('#error-studentName')?.textContent).toBeTruthy();
  expect(
    host.querySelector('#enroll-step-button-2')?.getAttribute('aria-expanded')
  ).toBe('false');
  expect(supabase.from).not.toHaveBeenCalled();
});

it('replaces loading cards immediately and retains useful results after a failed refresh', async () => {
  const refetch = vi.fn();
  const grid = (loading: boolean, error: boolean, rows: string[] = []) => (
    <UpdateGrid
      label="news"
      empty="No news yet"
      query={{
        isLoading: loading,
        isFetching: loading,
        error: error ? new Error('test') : null,
        refetch,
      }}
    >
      {rows.map((title) => (
        <UpdateCard
          key={title}
          title={title}
          image={null}
          date="Today"
          href="/news/1"
          description="Test news"
          onRead={() => {}}
        />
      ))}
    </UpdateGrid>
  );
  await show(grid(true, false));
  expect(
    host.querySelector('[role="status"]')?.getAttribute('aria-label')
  ).toBe('Loading news');
  expect(host.querySelector('.gs-placeholder')).toBeTruthy();
  await show(grid(false, false));
  expect(host.textContent).toContain('No news yet');
  expect(host.querySelector('.gs-placeholder')).toBeNull();
  await show(grid(false, true));
  act(() => host.querySelector('button')!.click());
  expect(refetch).toHaveBeenCalledTimes(1);
  await show(grid(false, true, ['First story']));
  expect(host.querySelector('article a')?.getAttribute('href')).toBe('/news/1');
  expect(host.querySelector('[role="alert"]')).toBeNull();
});

it('clears pending image retries when changing photos and shows the newly loaded image immediately', async () => {
  vi.useFakeTimers();
  try {
    const photo = (src: string) => <SmartImage src={src} alt="Training" />;
    await show(photo('/first.webp'));
    act(() => {
      host.querySelector('img')!.dispatchEvent(new Event('error'));
    });
    await show(photo('/next.webp'));
    const second = host.querySelector('img')!;
    act(() => {
      second.dispatchEvent(new Event('load'));
      vi.advanceTimersByTime(800);
    });
    expect(second.getAttribute('src')).toBe('/next.webp');
    expect(second.classList.contains('opacity-100')).toBe(true);
    expect(host.querySelector('.motion-safe\\:animate-pulse')).toBeNull();
  } finally {
    vi.useRealTimers();
  }
});

it('uses the academy calendar, handles missing dates and only labels real ranges as multi-day', () => {
  const day = '2027-01-16';
  expect(publicDate('2027-01-15T21:30:00Z')).toBe(publicDate(day));
  expect(eventDates(null, day, day)).toEqual({
    display: publicDate(day),
    isMultiDay: false,
  });
  expect(eventDates('bad', 'bad').display).toBe('Date to be confirmed');
  expect(eventDates(day, '2027-01-17').isMultiDay).toBe(true);
});

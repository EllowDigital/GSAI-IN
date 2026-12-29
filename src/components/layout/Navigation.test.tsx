// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import {
  createMemoryRouter,
  RouterProvider,
  useLocation,
  type NavigateFunction,
} from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { navLinks } from '@/constants/navLinks';
import Navbar from './Navbar';
import ScrollToTop from './ScrollToTop';

let root: ReturnType<typeof createRoot>;
let host: HTMLDivElement;
let router: ReturnType<typeof createMemoryRouter>;
let go: NavigateFunction;
const scroll = vi.fn();
function CurrentPage() {
  const { pathname } = useLocation();
  return <main id="public-content">{pathname}</main>;
}
beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('scrollTo', scroll);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  router = createMemoryRouter(
    [
      {
        path: '*',
        element: (
          <>
            <ScrollToTop />
            <Navbar />
            <CurrentPage />
          </>
        ),
      },
    ],
    { initialEntries: ['/programs/karate'] }
  );
  go = router.navigate;
  await act(async () => root.render(<RouterProvider router={router} />));
  scroll.mockClear();
});
afterEach(async () => {
  await act(async () => root.unmount());
  router.dispose();
  host.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('navigates to each standalone page from a nested route and highlights the current section', async () => {
  const active = () =>
    host.querySelector('nav a[aria-current="page"]')?.getAttribute('href');
  expect(active()).toBe('/programs');
  for (const { href } of navLinks) {
    const link = host.querySelector<HTMLAnchorElement>(
      'nav a[href="' + href + '"]:not([aria-label])'
    );
    expect(link, href).toBeTruthy();
    await act(async () => link!.click());
    expect(host.querySelector('main')?.textContent).toBe(href);
    expect(active()).toBe(href);
  }
});

it('resets scroll when reselecting the page, preserves filter changes and restores history', async () => {
  vi.stubGlobal('scrollY', 350);
  act(() => {
    window.dispatchEvent(new Event('scroll'));
  });
  await act(async () => go('/programs/karate?filter=all'));
  expect(scroll).not.toHaveBeenCalled();
  await act(async () => go('/programs/karate?filter=all'));
  expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
  await act(async () => go(-2));
  await vi.waitFor(() =>
    expect(scroll).toHaveBeenLastCalledWith(
      expect.objectContaining({ top: 350 })
    )
  );
});

it('locates deferred home sections and stops moving the page once the reader intervenes', async () => {
  await act(async () => go('/#contact'));
  const target = document.createElement('div');
  target.dataset.section = 'contact';
  vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
    top: 820,
  } as DOMRect);
  host.querySelector('main')!.append(target);
  await vi.waitFor(() =>
    expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ top: 820 }))
  );
  window.dispatchEvent(new Event('wheel'));
  scroll.mockClear();
  target.append('Loaded');
  await new Promise(requestAnimationFrame);
  expect(scroll).not.toHaveBeenCalled();
});

it('keeps navigation current on individual article and event pages', async () => {
  for (const [page, group] of [
    ['/blog/abc', '/blogs'],
    ['/event/abc', '/events'],
    ['/news/abc', '/news'],
  ]) {
    await act(async () => go(page));
    expect(
      host.querySelector('nav a[aria-current="page"]')?.getAttribute('href')
    ).toBe(group);
  }
});

it('mounts the mobile menu on demand and releases its listeners on dismissal or desktop resize', async () => {
  const media = new EventTarget();
  const add = vi.spyOn(media, 'addEventListener');
  const remove = vi.spyOn(media, 'removeEventListener');
  vi.stubGlobal('matchMedia', () => media);
  // jsdom provides the dialog element but does not implement its modal methods.
  const dialog = HTMLDialogElement.prototype;
  const show = Object.getOwnPropertyDescriptor(dialog, 'showModal');
  const close = Object.getOwnPropertyDescriptor(dialog, 'close');
  Object.defineProperties(dialog, {
    showModal: {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.open = true;
      },
    },
    close: {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.open = false;
      },
    },
  });
  try {
    const trigger = host.querySelector<HTMLButtonElement>(
      'button[aria-label="Open mobile menu"]'
    )!;
    const panel = () =>
      document.querySelector<HTMLDialogElement>(
        'dialog[data-surface="navigation"]'
      );
    expect(panel()).toBeNull();
    act(() => trigger.click());
    expect(panel()?.open).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    act(() =>
      panel()
        ?.querySelector<HTMLButtonElement>(
          'button[aria-label="Close navigation"]'
        )
        ?.click()
    );
    expect(panel()?.open).toBe(false);
    act(() => trigger.click());
    act(() => {
      media.dispatchEvent(new Event('change'));
    });
    expect(panel()?.open).toBe(false);
    act(() => trigger.click());
    act(() => {
      window.dispatchEvent(new Event('popstate'));
    });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(remove.mock.calls).toEqual(add.mock.calls);
  } finally {
    for (const [name, descriptor] of [
      ['showModal', show],
      ['close', close],
    ] as const) {
      if (descriptor) Object.defineProperty(dialog, name, descriptor);
      else Reflect.deleteProperty(dialog, name);
    }
  }
});

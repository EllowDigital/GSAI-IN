// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, afterEach, expect, it, vi } from 'vitest';
import HeroPhotos from './HeroPhotos';

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let reduced = false;
let intersect: IntersectionObserverCallback;
const disconnect = vi.fn();
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({
    matches: reduced,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        intersect = callback;
      }
      observe() {}
      disconnect() {
        disconnect();
      }
    }
  );
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  reduced = false;
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
function load(index: number) {
  act(() =>
    container.querySelectorAll('img')[index].dispatchEvent(new Event('load'))
  );
}
function tick() {
  act(() => vi.advanceTimersByTime(6000));
}
function active() {
  return container
    .querySelector('[data-testid="hero-photos"]')
    ?.getAttribute('data-active');
}
function button(label: string) {
  return container.querySelector<HTMLButtonElement>(
    `button[aria-label="${label}"]`
  )!;
}

it('loads the opening photo first and rotates every six seconds only after the next photo loads', () => {
  act(() => root.render(<HeroPhotos />));
  expect(container.querySelectorAll('img')).toHaveLength(1);
  expect(container.querySelector('img')?.getAttribute('fetchpriority')).toBe(
    'high'
  );
  load(0);
  expect(container.querySelectorAll('img')).toHaveLength(2);
  tick();
  expect(active()).toBe('0');
  load(1);
  act(() => vi.advanceTimersByTime(5999));
  expect(active()).toBe('0');
  act(() => vi.advanceTimersByTime(1));
  expect(active()).toBe('1');
  expect(container.querySelectorAll('img')).toHaveLength(3);
});

it('pauses automatic changes and lets visitors select a photo without a blank frame', () => {
  act(() => root.render(<HeroPhotos />));
  load(0);
  load(1);
  act(() => button('Pause hero slideshow').click());
  tick();
  expect(active()).toBe('0');
  act(() => button('Show focus photograph').click());
  expect(active()).toBe('0');
  load(2);
  expect(active()).toBe('2');
  expect(button('Show focus photograph').getAttribute('aria-pressed')).toBe(
    'true'
  );
  tick();
  expect(active()).toBe('2');
});

it('stops rotation offscreen, resumes on return, and cleans up observers', () => {
  act(() => root.render(<HeroPhotos />));
  load(0);
  load(1);
  act(() =>
    intersect(
      [{ isIntersecting: false } as IntersectionObserverEntry],
      {} as IntersectionObserver
    )
  );
  tick();
  expect(active()).toBe('0');
  act(() =>
    intersect(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver
    )
  );
  tick();
  expect(active()).toBe('1');
  act(() => root.render(null));
  expect(disconnect).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});

it('keeps reduced-motion photography still while allowing manual selection', () => {
  reduced = true;
  act(() => root.render(<HeroPhotos />));
  load(0);
  load(1);
  tick();
  expect(active()).toBe('0');
  expect(button('Pause hero slideshow')).toBeNull();
  act(() => button('Show practice photograph').click());
  expect(active()).toBe('1');
});

it('loads the silent loop only when selected and preserves an image fallback', async () => {
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const pause = vi
    .spyOn(HTMLMediaElement.prototype, 'pause')
    .mockImplementation(() => {});
  act(() => root.render(<HeroPhotos />));
  expect(container.querySelector('video')).toBeNull();
  act(() =>
    container.querySelector<HTMLButtonElement>('.hero-motion-choice')!.click()
  );
  const video = container.querySelector('video')!;
  expect(video.muted).toBe(true);
  expect(video.loop).toBe(true);
  expect(video.getAttribute('preload')).toBe('none');
  expect(play).toHaveBeenCalled();
  act(() => button('Pause hero slideshow').click());
  expect(pause).toHaveBeenCalled();
  act(() => video.dispatchEvent(new Event('error')));
  expect(container.querySelector('video')).toBeNull();
  expect(active()).toBe('0');
  play.mockRestore();
  pause.mockRestore();
});

// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import PresenterFilm from './PresenterFilm';

it('plays only on request with one custom control and recovers from errors', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const pause = vi
    .spyOn(HTMLMediaElement.prototype, 'pause')
    .mockImplementation(() => {});
  const host = document.createElement('div');
  const root = createRoot(host);
  document.body.append(host);
  const button = (label: string) =>
    host.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!;
  try {
    await act(async () =>
      root.render(
        <PresenterFilm name="Your first class" src="/a.mp4" poster="/a.webp" />
      )
    );
    const video = host.querySelector('video')!;
    expect(video.controls).toBe(false);
    expect(video.autoplay).toBe(false);
    expect(video.getAttribute('preload')).toBe('none');
    expect(play).not.toHaveBeenCalled();

    await act(async () => button('Play video: Your first class').click());
    expect(play).toHaveBeenCalledOnce();
    Object.defineProperty(video, 'paused', { value: false });
    await act(async () => video.dispatchEvent(new Event('play')));
    await act(async () => button('Pause video: Your first class').click());
    expect(pause).toHaveBeenCalledOnce();

    await act(async () => video.dispatchEvent(new Event('error')));
    expect(host.querySelector('[role="alert"]')).not.toBeNull();
    await act(async () => host.querySelector('button')!.click());
    expect(button('Play video: Your first class')).not.toBeNull();
  } finally {
    act(() => root.unmount());
    host.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});

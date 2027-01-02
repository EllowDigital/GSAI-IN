// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import AcademyExplainer from './AcademyExplainer';
import explainerVideo from '@/assets/videos/academy-explainer.mp4.asset.json';

it('uses custom play and pause, has no captions and retries errors', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const pause = vi
    .spyOn(HTMLMediaElement.prototype, 'pause')
    .mockImplementation(() => {});
  const host = document.createElement('div');
  const root = createRoot(host);
  document.body.append(host);
  try {
    await act(async () =>
      root.render(
        <MemoryRouter>
          <AcademyExplainer embedded />
        </MemoryRouter>
      )
    );
    const video = host.querySelector('video')!;
    expect(video.getAttribute('src')).toBe(explainerVideo.url);
    expect(video.controls).toBe(false);
    expect(video.muted).toBe(false);
    expect(host.querySelector('track')).toBeNull();
    await act(async () =>
      host
        .querySelector<HTMLButtonElement>('[aria-label="Play academy explainer"]')!
        .click()
    );
    expect(play).toHaveBeenCalledOnce();
    Object.defineProperty(video, 'paused', {
      value: false,
      configurable: true,
    });
    await act(async () => video.dispatchEvent(new Event('play')));
    await act(async () =>
      host
        .querySelector<HTMLButtonElement>('[aria-label="Pause academy explainer"]')!
        .click()
    );
    expect(pause).toHaveBeenCalledOnce();
    await act(async () => video.dispatchEvent(new Event('pause')));
    expect(
      host.querySelector('[aria-label="Play academy explainer"]')
    ).not.toBeNull();
    await act(async () => video.dispatchEvent(new Event('error')));
    expect(host.querySelector('[role="alert"]')).not.toBeNull();
    await act(async () =>
      host.querySelector<HTMLButtonElement>('.academy-explainer-retry')!.click()
    );
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(host.querySelector('video')?.controls).toBe(false);
  } finally {
    act(() => root.unmount());
    host.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});

// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import TrainingFilm from './TrainingFilm';

it('uses custom play and pause, keeps captions on and retries errors', async () => {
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
          <TrainingFilm story="/story.mp4" poster="/poster.webp" />
        </MemoryRouter>
      )
    );
    expect(host.querySelector('video')?.getAttribute('src')).toBe('/story.mp4');
    const captionTrack = { mode: 'showing' };
    Object.defineProperty(host.querySelector('video'), 'textTracks', {
      value: [captionTrack],
      configurable: true,
    });
    expect(host.textContent).not.toContain('English captions');
    captionTrack.mode = 'hidden';
    await act(async () =>
      host.querySelector('video')!.dispatchEvent(new Event('loadedmetadata'))
    );
    expect(captionTrack.mode).toBe('showing');
    await act(async () =>
      host
        .querySelector<HTMLButtonElement>('[aria-label="Play training story"]')!
        .click()
    );
    expect(play).toHaveBeenCalledOnce();
    expect(host.querySelector('video')?.controls).toBe(false);
    Object.defineProperty(host.querySelector('video'), 'paused', {
      value: false,
      configurable: true,
    });
    await act(async () =>
      host.querySelector('video')!.dispatchEvent(new Event('play'))
    );
    await act(async () =>
      host
        .querySelector<HTMLButtonElement>(
          '[aria-label="Pause training story"]'
        )!
        .click()
    );
    expect(pause).toHaveBeenCalledOnce();
    await act(async () =>
      host.querySelector('video')!.dispatchEvent(new Event('pause'))
    );
    expect(
      host.querySelector('[aria-label="Play training story"]')
    ).not.toBeNull();
    await act(async () =>
      host.querySelector('video')!.dispatchEvent(new Event('error'))
    );
    expect(host.querySelector('[role="alert"]')).not.toBeNull();
    const retryButton = Array.from(host.querySelectorAll('button')).find(
      (b) => b.textContent === 'Try again'
    )!;
    await act(async () => retryButton.click());
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(host.querySelector('video')?.getAttribute('src')).toBe('/story.mp4');
    expect(host.querySelector('video')?.controls).toBe(false);
  } finally {
    act(() => root.unmount());
    host.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});

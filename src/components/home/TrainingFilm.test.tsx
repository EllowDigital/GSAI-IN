// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import TrainingFilm from './TrainingFilm';

it('pauses the old film and resets playback and errors when changing versions', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const pause = vi
    .spyOn(HTMLMediaElement.prototype, 'pause')
    .mockImplementation(() => {});
  const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
  const host = document.createElement('div');
  const root = createRoot(host);
  document.body.append(host);
  try {
    await act(async () =>
      root.render(
        <MemoryRouter>
          <TrainingFilm
            scenes="/scenes.mp4"
            story="/story.mp4"
            poster="/poster.webp"
          />
        </MemoryRouter>
      )
    );
    expect(host.querySelector('video')?.getAttribute('src')).toBe('/story.mp4');
    await act(async () =>
      host
        .querySelector<HTMLButtonElement>('[aria-label="Play training story"]')!
        .click()
    );
    expect(play).toHaveBeenCalledOnce();
    expect(host.querySelector('video')?.controls).toBe(true);
    const sceneButton = Array.from(host.querySelectorAll('button')).find(
      (b) => b.textContent === 'Training scenes only'
    )!;
    await act(async () => sceneButton.click());
    expect(pause).toHaveBeenCalledOnce();
    expect(host.querySelector('video')?.getAttribute('src')).toBe(
      '/scenes.mp4'
    );
    expect(host.querySelector('video')?.controls).toBe(false);
    await act(async () =>
      host.querySelector('video')!.dispatchEvent(new Event('error'))
    );
    expect(host.querySelector('[role="alert"]')).not.toBeNull();
    const storyButton = Array.from(host.querySelectorAll('button')).find(
      (b) => b.textContent === 'With animated titles'
    )!;
    await act(async () => storyButton.click());
    expect(host.querySelector('[role="alert"]')).toBeNull();
    expect(host.querySelector('video')?.getAttribute('src')).toBe('/story.mp4');
    expect(storyButton.getAttribute('aria-pressed')).toBe('true');
  } finally {
    act(() => root.unmount());
    host.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});

// @vitest-environment jsdom
/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { it, expect, vi } from 'vitest';
import { InstallApp, InstallProvider } from './InstallApp';

it('retains a pre-mount offer, consumes it once, handles dismissal and suppresses installed apps', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('isSecureContext', true);
  const html = readFileSync('index.html', 'utf8');
  const script = html.split('window.gsaiInstall = ')[1].split('</script>')[0];
  const link = document.createElement('link');
  link.rel = 'manifest';
  link.href = '/manifest.webmanifest';
  document.head.append(link);
  const container = document.createElement('div');
  const root = createRoot(container);
  const offer = (outcome: string) => {
    const prompt = vi.fn(async () => {});
    const event = Object.assign(
      new Event('beforeinstallprompt', { cancelable: true }),
      { prompt, userChoice: Promise.resolve({ outcome }) }
    );
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    return prompt;
  };
  try {
    new Function('window.gsaiInstall = ' + script)();
    const early = offer('dismissed');
    await act(async () =>
      root.render(
        <MemoryRouter>
          <InstallProvider>
            <InstallApp />
            <InstallApp />
          </InstallProvider>
        </MemoryRouter>
      )
    );
    expect(early).not.toHaveBeenCalled();
    await act(async () => {
      container.querySelectorAll('button').forEach((b) => b.click());
    });
    expect(early).toHaveBeenCalledTimes(1);
    await act(async () => container.querySelector('button')!.click());
    expect(container.textContent).toContain('browser menu');
    await act(async () => {
      offer('accepted');
    });
    await act(async () => container.querySelector('button')!.click());
    expect(container.querySelector('button')).toBeNull();
    await act(async () => {
      window.dispatchEvent(new Event('appinstalled'));
    });
    expect(container.textContent).toBe('');
  } finally {
    await act(async () => root.unmount());
    link.remove();
    vi.unstubAllGlobals();
  }
});

// @vitest-environment jsdom
/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { it, expect, vi } from 'vitest';
import { InstallApp, InstallProvider } from './InstallApp';

function setup() {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('isSecureContext', true);
  window.gsaiInstall = { offers: new Map(), installed: new Set() };
  const link = document.createElement('link');
  link.rel = 'manifest';
  link.href = '/manifest.webmanifest';
  document.head.append(link);
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  const render = async () => {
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
  };
  return { container, root, link, render };
}

async function cleanup({ root, link }: ReturnType<typeof setup>) {
  await act(async () => root.unmount());
  link.remove();
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
}

it('retains a pre-mount offer, consumes it once, hides dismissed desktop offers and suppresses installed apps', async () => {
  const html = readFileSync('index.html', 'utf8');
  const script = html.split('window.gsaiInstall = ')[1].split('</script>')[0];
  const { container, root, link, render } = setup();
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
    await render();
    expect(container.querySelectorAll('button')).toHaveLength(2);
    expect(early).not.toHaveBeenCalled();
    await act(async () => {
      container.querySelectorAll('button').forEach((b) => b.click());
    });
    expect(early).toHaveBeenCalledTimes(1);
    expect(container.querySelector('button')).toBeNull();
    await act(async () => {
      offer('accepted');
    });
    expect(container.querySelector('button')).not.toBeNull();
    await act(async () => container.querySelector('button')!.click());
    expect(container.querySelector('button')).toBeNull();
    await act(async () => {
      window.dispatchEvent(new Event('appinstalled'));
    });
    expect(container.textContent).toBe('');
  } finally {
    await cleanup({ root, link, container, render });
  }
});

it('hides install controls when the browser has no install support', async () => {
  const { container, root, link, render } = setup();
  try {
    await render();
    expect(container.textContent).toBe('');
  } finally {
    await cleanup({ root, link, container, render });
  }
});

it('keeps manual Add to Home Screen guidance on iOS', async () => {
  vi.stubGlobal('navigator', {
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1',
    platform: 'iPhone',
    maxTouchPoints: 1,
  });
  const { container, root, link, render } = setup();
  try {
    await render();
    expect(container.textContent).toContain('Install academy app');
    await act(async () => container.querySelector('button')!.click());
    expect(container.textContent).toContain('Add to Home Screen');
  } finally {
    await cleanup({ root, link, container, render });
  }
});

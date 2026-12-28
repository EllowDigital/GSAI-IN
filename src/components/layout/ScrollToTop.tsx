import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

function anchorName(hash: string, pathname: string) {
  if (!hash) return pathname === '/corporate' ? 'corporate' : '';
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return '';
  }
}

// Old homepage links point to sections whose children may not have loaded yet.
// The wrapper has a stable data-section even while its contents are deferred.
function findTarget(name: string) {
  return (
    Array.from(document.querySelectorAll<HTMLElement>('[data-section]')).find(
      (el) => el.dataset.section === name
    ) ?? document.getElementById(name)
  );
}

export default function ScrollToTop() {
  const location = useLocation();
  const action = useNavigationType();
  const previous = useRef<typeof location>();
  const positions = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const old = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    return () => {
      history.scrollRestoration = old;
    };
  }, []);
  useLayoutEffect(() => {
    const { pathname, hash, search, key } = location;
    const last = previous.current;
    previous.current = location;
    const name = anchorName(hash, pathname);
    const main = document.getElementById('public-content');
    const saved = positions.current;
    const restore = action === 'POP' && main ? saved.get(key) : undefined;
    const queryOnly =
      last?.pathname === pathname &&
      last.search !== search &&
      last.hash === hash;
    const remember = () => {
      if (!main && !document.getElementById('public-content')) return;
      saved.set(key, window.scrollY);
      if (saved.size > 50) saved.delete(saved.keys().next().value!);
    };
    window.addEventListener('scroll', remember, { passive: true });
    let cleanup = () => {};
    if (!queryOnly || restore !== undefined) {
      const scroll = (top: number) =>
        window.scrollTo({
          top: Math.max(0, top),
          left: 0,
          behavior: 'instant',
        });
      if (!name && !restore) scroll(0);
      else {
        let frame = 0;
        const align = () => {
          if (restore !== undefined) {
            scroll(restore);
            return;
          }
          const target = findTarget(name);
          if (!target) return;
          const header = document.querySelector(
            'nav[aria-label="Main navigation"]'
          );
          const inset = header?.getBoundingClientRect().bottom ?? 0;
          scroll(window.scrollY + target.getBoundingClientRect().top - inset);
        };
        const schedule = () => {
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(align);
        };
        const observer =
          typeof ResizeObserver !== 'undefined'
            ? new ResizeObserver(schedule)
            : null;
        observer?.observe(main ?? document.body);
        const mutations = new MutationObserver(schedule);
        mutations.observe(main ?? document.body, {
          childList: true,
          subtree: true,
        });
        const stop = () => {
          cancelAnimationFrame(frame);
          clearTimeout(timeout);
          observer?.disconnect();
          mutations.disconnect();
          for (const event of interactions)
            window.removeEventListener(event, stop);
        };
        const timeout = setTimeout(stop, 5000);
        const interactions = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
        for (const event of interactions)
          window.addEventListener(event, stop, { passive: true });
        cleanup = stop;
        schedule();
      }
    }
    return () => {
      window.removeEventListener('scroll', remember);
      cleanup();
    };
  }, [location, action]);
  return null;
}

import '@/styles/public.css';
import '@/styles/story.css';
import { Suspense, useEffect, useRef } from 'react';
import { PublicSkeleton } from './PublicLoading';
import Preloader from '@/components/common/Preloader';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import FooterSection from '@/components/layout/FooterSection';

/** One shell for every public route; portals deliberately stay outside it. */
export default function PublicLayout() {
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const previous = useRef(pathname);
  useEffect(() => {
    if (previous.current !== pathname && !window.location.hash)
      main.current?.focus({ preventScroll: true });
    previous.current = pathname;
  }, [pathname]);
  const isHome = pathname === '/';

  return (
    <div className="public-site min-h-dvh bg-ink-deep font-body text-bone">
      <a
        href="#public-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-sm focus:bg-ember focus:px-5 focus:py-3 focus:text-ember-foreground"
      >
        Skip to content
      </a>
      <Navbar />
      <main
        ref={main}
        id="public-content"
        tabIndex={-1}
        className={
          isHome ? 'public-content public-content-home' : 'public-content'
        }
      >
        <Suspense
          key={pathname}
          fallback={
            isHome ? (
              <Preloader inline />
            ) : (
              <PublicSkeleton
                label="page"
                layout={
                  isHome
                    ? 'home'
                    : /^\/(blog|event|news)\//.test(pathname)
                      ? 'detail'
                      : 'page'
                }
              />
            )
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <FooterSection
        showCta={!['/', '/enroll', '/contact'].includes(pathname)}
      />
    </div>
  );
}

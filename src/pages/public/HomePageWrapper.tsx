import React, { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/services/supabase/client';
import Index from '@/pages/public/HomePage';
import { ACADEMY_CONTACT_EMAIL } from '@/config/contact';

const HomePageWrapper: React.FC = () => {
  const navigate = useNavigate();
  const { pathname, hash, search } = useLocation();
  const success = new URLSearchParams(search).get('success') === '1';
  const [showSuccessBanner, setShowSuccessBanner] = useState(success);

  // The auth subscription includes INITIAL_SESSION. Public content can paint immediately.
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (
        ['INITIAL_SESSION', 'SIGNED_IN', 'TOKEN_REFRESHED'].includes(event) &&
        session?.user.email?.toLowerCase() ===
          ACADEMY_CONTACT_EMAIL.toLowerCase()
      ) {
        navigate('/admin/dashboard', { replace: true });
      }
    });
    return () => subscription.unsubscribe();
  }, [navigate]);

  useEffect(() => {
    const target =
      hash.slice(1) || (pathname === '/corporate' ? 'corporate' : '');
    if (!target) return;
    // Scroll straight to the placeholder so intermediate sections stay deferred.
    const frame = requestAnimationFrame(() => {
      const section =
        Array.from(
          document.querySelectorAll<HTMLElement>('[data-section]')
        ).find((element) => element.dataset.section === target) ??
        document.getElementById(target);
      if (section)
        window.scrollTo({
          top: section.getBoundingClientRect().top + window.scrollY - 80,
          behavior: 'instant',
        });
    });
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash]);

  useEffect(() => {
    if (!success) return;
    setShowSuccessBanner(true);
    const params = new URLSearchParams(search);
    params.delete('success');
    navigate({ pathname, search: params.toString(), hash }, { replace: true });
  }, [success, pathname, hash, search, navigate]);

  return (
    <div className="dark bg-black min-h-screen">
      {showSuccessBanner && (
        <div className="fixed top-4 left-0 right-0 z-[9999] px-4">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 rounded-xl border border-ember/20 bg-ink-deep/95 p-4 shadow-lg shadow-ember/10 backdrop-blur-md">
            <div className="flex items-center gap-3 text-sm sm:text-base text-bone">
              <div className="p-2 bg-yellow-500/10 rounded-full">
                <svg
                  className="w-5 h-5 text-ember"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M20 6L9 17l-5-5" />
                </svg>
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-bone">Message sent</span>
                <span className="text-bone/60 text-xs sm:text-sm">
                  Thanks — we'll get back to you soon.
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowSuccessBanner(false)}
                className="rounded-full p-2 text-bone/60 hover:bg-bone/10 hover:text-bone transition-colors"
                aria-label="Dismiss success banner"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}
      <Index />
    </div>
  );
};

export default HomePageWrapper;

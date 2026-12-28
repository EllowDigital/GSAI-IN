import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate, useLocation } from 'react-router-dom';
import Index from '@/pages/public/HomePage';

// Preserve published section URLs after moving long-form material to its own pages.
const movedSections = new Map([
  ['#about-academy', '/locations/lucknow#about-academy'],
  ['#location', '/contact#location'],
  ['#gallery', '/gallery'],
  ['#events', '/events'],
  ['#blog', '/blogs'],
  ['#blogs', '/blogs'],
  ['#news', '/news'],
  ['#competitions', '/competitions'],
  ['#achievements', '/achievements'],
  ['#results', '/achievements#results'],
  ['#testimonials', '/coaches#testimonials'],
  ['#corporate', '/corporate'],
  ['#recognitions', '/about#recognitions'],
  ['#faq', '/faq'],
  ['#programs-admissions-faq', '/faq#programs-admissions-faq'],
  ['#founder', '/members'],
]);

const HomePageWrapper: React.FC = () => {
  const navigate = useNavigate();
  const { pathname, hash, search } = useLocation();
  const success = new URLSearchParams(search).get('success') === '1';
  const [showSuccessBanner, setShowSuccessBanner] = useState(success);

  useEffect(() => {
    if (!success) return;
    const params = new URLSearchParams(search);
    params.delete('success');
    navigate({ pathname, search: params.toString(), hash }, { replace: true });
  }, [success, pathname, hash, search, navigate]);

  const destination = movedSections.get(hash);
  if (destination && !success) {
    const [path, anchor] = destination.split('#');
    return (
      <Navigate
        replace
        to={{ pathname: path, search, hash: anchor ? '#' + anchor : '' }}
      />
    );
  }
  return (
    <div className="dark bg-ink-deep min-h-screen">
      {showSuccessBanner && (
        <div role="status" className="fixed top-24 left-0 right-0 z-[60] px-4">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 rounded-xl border border-ember/20 bg-ink-deep/95 p-4 shadow-lg shadow-ember/10 backdrop-blur-md">
            <div className="flex items-center gap-3 text-sm sm:text-base text-bone">
              <div className="p-2 bg-ember/10 rounded-full">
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
                className="grid size-11 place-items-center rounded-full text-bone/60 hover:bg-bone/10 hover:text-bone transition-colors"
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

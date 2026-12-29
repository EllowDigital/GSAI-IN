import { sources, detailPath, publicCopy } from '@/seo/publicRecords';
import { useEffect, lazy, Suspense } from 'react';
import { Navigate, Routes, Route, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';

import { Toaster } from '@/components/ui/toaster';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { performanceMonitor } from '@/utils/performance';
import { initializeAuthTelemetry } from '@/utils/authTelemetry';

import Preloader from '@/components/common/Preloader';
import OfflineBanner from '@/components/common/OfflineBanner';
import { InstallProvider } from '@/components/common/InstallApp';
import EnvCheckBanner from '@/components/common/EnvCheckBanner';
import EnhancedErrorBoundary from '@/components/feedback/EnhancedErrorBoundary';
import PageTracker from '@/components/layout/PageTracker';
import RouteTitleManager from '@/components/layout/RouteTitleManager';
import ScrollToTop from '@/components/layout/ScrollToTop';
import PublicLayout from '@/components/public/PublicLayout';
import { getPortalPwaScope, syncManifestForPath } from '@/utils/pwa';

// Lazy load components for better performance
const HomePageWrapper = lazy(() => import('@/pages/public/HomePageWrapper'));
const NotFound = lazy(() => import('@/pages/public/NotFoundPage'));
const PrivacyPage = lazy(() => import('@/pages/public/PrivacyPage'));
const TermsPage = lazy(() => import('@/pages/public/TermsPage'));
const BlogPost = lazy(() => import('@/pages/public/BlogPostPage'));
const EventDetail = lazy(() => import('@/pages/public/EventDetailPage'));
const NewsDetail = lazy(() => import('@/pages/public/NewsDetailPage'));
const AllEventsPage = lazy(() => import('@/pages/public/AllEventsPage'));
const AllNewsPage = lazy(() => import('@/pages/public/AllNewsPage'));
const AllBlogsPage = lazy(() => import('@/pages/public/AllBlogsPage'));
const AllGalleryPage = lazy(() => import('@/pages/public/AllGalleryPage'));
const LocationLucknow = lazy(
  () => import('@/pages/public/LocationLucknowPage')
);
const ProgramDetail = lazy(() => import('@/pages/public/ProgramDetailPage'));
const AllProgramsPage = lazy(() => import('@/pages/public/AllProgramsPage'));
const AllCompetitionsPage = lazy(
  () => import('@/pages/public/AllCompetitionsPage')
);
const EnrollPage = lazy(() => import('@/pages/public/EnrollPage'));
const ProgramFinderPage = lazy(
  () => import('@/pages/public/ProgramFinderPage')
);
const CitationsPage = lazy(() => import('@/pages/public/CitationsPage'));
const PressPage = lazy(() => import('@/pages/public/PressPage'));
const AboutPage = lazy(() => import('@/pages/public/AboutPage'));
const CorporatePage = lazy(() => import('@/pages/public/CorporatePage'));
const CoachesPage = lazy(() => import('@/pages/public/CoachesPage'));
const MembersPage = lazy(() => import('@/pages/public/MembersPage'));
const FacilitiesPage = lazy(() => import('@/pages/public/FacilitiesPage'));
const AchievementsPage = lazy(() => import('@/pages/public/AchievementsPage'));
const FaqPage = lazy(() => import('@/pages/public/FaqPage'));
const ContactPage = lazy(() => import('@/pages/public/ContactPage'));
const StudentPortal = lazy(() => import('./pages/student/StudentPortal'));

const CmsPortal = lazy(() => import('./pages/admin/CmsPortal'));
const AdminArea = lazy(() => import('./pages/admin/AdminArea'));

// Enhanced QueryClient with better error handling and performance
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        // Don't retry auth errors
        if (
          error?.message?.includes('refresh_token_not_found') ||
          error?.message?.includes('Invalid Refresh Token') ||
          (error &&
            'status' in error &&
            [400, 401, 403, 404, 422].includes(Number(error.status)))
        ) {
          return false;
        }
        return failureCount < 2;
      },
      staleTime: 1000 * 60 * 10, // 10 minutes
      gcTime: 1000 * 60 * 60, // 60 minutes
      refetchOnMount: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      networkMode: 'offlineFirst',
    },
    mutations: {
      retry: false,
      networkMode: 'offlineFirst',
    },
  },
});

// Reuse the anonymous record returned with a direct detail request.
const seed = document.getElementById('academy-record');
if (seed) {
  try {
    const match = detailPath.exec(location.pathname);
    const row = JSON.parse(seed.textContent || 'null');
    if (match && row?.id === match[2].toLowerCase()) {
      const { table } = sources[match[1].toLowerCase() as keyof typeof sources];
      queryClient.setQueryData(
        [table, 'public', 'detail', row.id],
        publicCopy(row)
      );
    }
  } catch {
    /* A missing or invalid seed falls back to the normal query. */
  }
  seed.remove();
}

const App = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    syncManifestForPath(pathname);
  }, [pathname]);
  useEffect(() => {
    initializeAuthTelemetry();
    return () => performanceMonitor.disconnect();
  }, []);

  return (
    <EnhancedErrorBoundary>
      <HelmetProvider>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            {/* GTM PageTracker for SPA routing - tracks all route changes */}
            <RouteTitleManager />
            <PageTracker />
            <ScrollToTop />

            <Toaster />
            <Sonner />
            {import.meta.env.DEV && <EnvCheckBanner />}
            <OfflineBanner />
            <InstallProvider key={getPortalPwaScope(pathname)}>
              <Suspense fallback={<Preloader />}>
                <Routes>
                  {/* --- ADMIN ROUTES --- */}
                  <Route path="/admin/*" element={<AdminArea />} />
                  <Route path="/cms/*" element={<CmsPortal />} />

                  {/* --- STUDENT PORTAL --- */}
                  <Route path="/student/*" element={<StudentPortal />} />

                  <Route element={<PublicLayout />}>
                    <Route path="/" element={<HomePageWrapper />} />
                    {/* CUSTOM ROUTES */}
                    <Route path="/privacy" element={<PrivacyPage />} />
                    <Route path="/terms" element={<TermsPage />} />
                    <Route path="/blog/:id" element={<BlogPost />} />
                    <Route path="/event/:id" element={<EventDetail />} />
                    <Route path="/news/:id" element={<NewsDetail />} />

                    {/* VIEW ALL PAGES */}
                    <Route
                      path="/event"
                      element={<Navigate to="/events" replace />}
                    />

                    <Route path="/events" element={<AllEventsPage />} />
                    <Route path="/news" element={<AllNewsPage />} />
                    <Route path="/blogs" element={<AllBlogsPage />} />
                    <Route path="/gallery" element={<AllGalleryPage />} />
                    <Route
                      path="/competitions"
                      element={<AllCompetitionsPage />}
                    />

                    {/* Dedicated section pages (mirror homepage anchors) */}
                    <Route path="/about" element={<AboutPage />} />
                    <Route path="/coaches" element={<CoachesPage />} />
                    <Route path="/members" element={<MembersPage />} />
                    <Route path="/facilities" element={<FacilitiesPage />} />
                    <Route
                      path="/achievements"
                      element={<AchievementsPage />}
                    />
                    <Route path="/faq" element={<FaqPage />} />
                    <Route path="/contact" element={<ContactPage />} />
                    <Route path="/corporate" element={<CorporatePage />} />

                    {/* Legacy static path aliases */}
                    <Route
                      path="/pages/privacy.html"
                      element={<Navigate to="/privacy" replace />}
                    />
                    <Route
                      path="/pages/terms.html"
                      element={<Navigate to="/terms" replace />}
                    />
                    <Route
                      path="/locations/lucknow"
                      element={<LocationLucknow />}
                    />
                    <Route path="/programs" element={<AllProgramsPage />} />
                    <Route path="/programs/:slug" element={<ProgramDetail />} />
                    <Route path="/enroll" element={<EnrollPage />} />
                    <Route
                      path="/program-finder"
                      element={<ProgramFinderPage />}
                    />
                    <Route path="/citations" element={<CitationsPage />} />
                    <Route path="/press" element={<PressPage />} />

                    <Route path="*" element={<NotFound />} />
                  </Route>
                </Routes>
              </Suspense>
            </InstallProvider>
          </TooltipProvider>
        </QueryClientProvider>
      </HelmetProvider>
    </EnhancedErrorBoundary>
  );
};

export default App;

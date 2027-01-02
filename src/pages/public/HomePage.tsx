import '@/styles/academy-home.css';
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import Seo from '@/components/seo/Seo';

import HeroSection from '@/components/home/HeroSection';
import ProgramsSection from '@/components/home/ProgramsSection';
import AcademyStory from '@/components/home/AcademyStory';
const AcademyLife = lazy(() =>
  import('@/components/home/AcademyLife').then((module) => ({
    default: module.AcademyLife,
  }))
);
const FirstSessionStory = lazy(() =>
  import('@/components/home/AcademyLife').then((module) => ({
    default: module.FirstSessionStory,
  }))
);
const TrainingFilm = lazy(() => import('@/components/home/TrainingFilm'));
const AcademyExplainer = lazy(
  () => import('@/components/public/AcademyExplainer')
);
const AcademyUpdates = lazy(() => import('@/components/home/AcademyUpdates'));
const ContactSection = lazy(() => import('@/components/home/ContactSection'));

function SectionSkeleton({
  height,
  alt = false,
}: {
  height: number;
  alt?: boolean;
}) {
  return (
    <div
      className={alt ? 'bg-ink-deep px-6 py-12' : 'bg-ink px-6 py-12'}
      style={{ minHeight: height }}
      aria-hidden="true"
    >
      <div className="mx-auto max-w-7xl space-y-5 motion-safe:animate-pulse">
        <div className="h-3 w-28 rounded-sm bg-ink-elevated" />
        <div className="h-12 w-2/3 rounded-sm bg-ink-elevated" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 rounded-md bg-ink-elevated" />
          ))}
        </div>
      </div>
    </div>
  );
}

// A single observer covers all deferred sections. Drop each target as it loads.
const pendingSections = new Map<Element, () => void>();
let observer: IntersectionObserver | undefined;
function watchSection(target: Element, show: () => void) {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) pendingSections.get(entry.target)?.();
      }
    },
    { rootMargin: '650px 0px' }
  );
  pendingSections.set(target, show);
  observer.observe(target);
  return () => {
    observer?.unobserve(target);
    pendingSections.delete(target);
    if (!pendingSections.size) {
      observer?.disconnect();
      observer = undefined;
    }
  };
}
function DeferredSection({
  id,
  children,
  minHeight = 220,
  alt = false,
}: {
  id?: string;
  children: ReactNode;
  minHeight?: number;
  alt?: boolean;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [shouldRender, setShouldRender] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (shouldRender) return;

    const target = hostRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;

    return watchSection(target, () => setShouldRender(true));
  }, [shouldRender]);

  return (
    <div
      ref={hostRef}
      data-section={id}
      style={{
        minHeight: shouldRender ? undefined : minHeight,
        scrollMarginTop: 'calc(var(--nav-height) + 1.5rem)',
      }}
      className="w-full"
      data-deferred-section="true"
    >
      {shouldRender && (
        <Suspense fallback={<SectionSkeleton height={minHeight} alt={alt} />}>
          {children}
        </Suspense>
      )}
    </div>
  );
}

export default function Index() {
  return (
    <div className="bg-ink w-full flex flex-col font-body antialiased">
      {/* Advanced SEO with comprehensive optimization */}
      <Seo page="/" />

      {/* Main Content with improved semantic structure */}
      <div className="flex-1 flex flex-col gap-0">
        <HeroSection />
        <ProgramsSection />
        <AcademyStory />
        <DeferredSection id="academy-life" minHeight={860}>
          <AcademyLife />
        </DeferredSection>
        <DeferredSection id="training-film" minHeight={560} alt>
          <TrainingFilm
            story="/assets/videos/training-story-narrated.mp4"
            poster="/assets/videos/training-poster.webp"
          />
        </DeferredSection>
        <DeferredSection id="academy-explainer" minHeight={580}>
          <AcademyExplainer />
        </DeferredSection>
        <DeferredSection id="updates" minHeight={920} alt>
          <AcademyUpdates />
        </DeferredSection>
        <DeferredSection id="first-session" minHeight={780}>
          <FirstSessionStory />
        </DeferredSection>
        <DeferredSection id="contact" minHeight={800} alt>
          <ContactSection />
        </DeferredSection>
      </div>
    </div>
  );
}

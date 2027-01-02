import PresenterFilm from '@/components/public/PresenterFilm';
import PublicPageIntro from '@/components/public/PublicPageIntro';
import React, { lazy, Suspense } from 'react';
import { Seo } from '@/components/seo/Seo';
import FaqSection from '@/components/home/FaqSection';

const ProgramsAdmissionsFaqSection = lazy(
  () => import('@/components/home/ProgramsAdmissionsFaqSection')
);

export default function FaqPage() {
  return (
    <>
      <Seo page="/faq" />
      <div className="bg-ink-deep font-body text-bone">
        <PublicPageIntro
          eyebrow="Questions & answers"
          ctaTo="/contact"
          ctaLabel="Ask a question"
          title="Training and"
          accent="admission FAQs."
          description="Find answers about fees, age groups, classes, facilities and how to enroll."
        />
        <div className="section-shell pt-10 sm:pt-14">
          <section
            className="presenter-feature presenter-feature--stacked mx-auto max-w-4xl"
            aria-labelledby="children-video-title"
          >
            <div>
              <p className="gs-eyebrow">For parents</p>
              <h2 id="children-video-title" className="gs-title mt-4">
                When can
                <span className="block text-ember">children start?</span>
              </h2>
              <p className="mt-4 leading-relaxed text-bone/75">
                Taekwondo from 4, karate from 5, Kalaripayattu from 6 and boxing
                from 8.
              </p>
            </div>
            <div>
              <PresenterFilm
                name="When children can start"
                src="/assets/videos/when-children-can-start.mp4"
                poster="/assets/videos/when-children-can-start-poster.webp"
              />
              <p className="presenter-feature-note">
                21 seconds · English with captions · AI-generated presenter and
                scenes
              </p>
            </div>
          </section>
        </div>
        <FaqSection standalone />
        <Suspense fallback={null}>
          <ProgramsAdmissionsFaqSection />
        </Suspense>
      </div>
    </>
  );
}

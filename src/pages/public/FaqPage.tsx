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
        <FaqSection standalone />
        <Suspense fallback={null}>
          <ProgramsAdmissionsFaqSection />
        </Suspense>
      </div>
    </>
  );
}

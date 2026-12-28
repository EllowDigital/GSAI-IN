import PublicPageIntro from '@/components/public/PublicPageIntro';
import React, { lazy, Suspense } from 'react';
import { Seo } from '@/components/seo/Seo';
import AboutSection from '@/components/home/AboutSection';

const RecognitionAffiliationsSection = lazy(
  () => import('@/components/home/RecognitionAffiliationsSection')
);

export default function AboutPage() {
  return (
    <>
      <Seo
        title="About GSAI | Lucknow Martial Arts Academy"
        description="Ghatak Sports Academy India (GSAI) is a government-recognised Lucknow academy training champions in Karate, Taekwondo, MMA, Boxing and Kalaripayattu."
        canonical="/about"
        keywords={[
          'about Ghatak Sports Academy',
          'martial arts academy Lucknow',
          'GSAI founder',
          'self defense academy India',
        ]}
      />
      <div className="bg-ink-deep font-body text-bone">
        <PublicPageIntro
          eyebrow="Our academy"
          ctaTo="/members"
          ctaLabel="Meet the founder"
          title="Built on purpose."
          accent="Driven by discipline."
          description="Discover the people, values and training culture behind Ghatak Sports Academy India."
        />
        <AboutSection standalone />
        <Suspense fallback={null}>
          <RecognitionAffiliationsSection />
        </Suspense>
      </div>
    </>
  );
}

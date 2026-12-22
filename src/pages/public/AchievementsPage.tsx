import PublicPageIntro from '@/components/public/PublicPageIntro';
import React, { lazy, Suspense } from 'react';
import Navbar from '@/components/layout/Navbar';
import FooterSection from '@/components/layout/FooterSection';
import { Seo } from '@/components/seo/Seo';
import AchievementSection from '@/components/home/AchievementSection';

const CompetitionResultsSection = lazy(
  () => import('@/components/home/CompetitionResultsSection')
);

export default function AchievementsPage() {
  return (
    <>
      <Seo
        title="Achievements & Championships | GSAI Lucknow"
        description="Medals, championships and student success stories at Ghatak Sports Academy India — proof of consistent excellence in martial arts training."
        canonical="/achievements"
        keywords={[
          'GSAI achievements',
          'martial arts champions Lucknow',
          'karate gold medal India',
        ]}
      />
      <Navbar />
      <main className="min-h-dvh bg-ink-deep pt-24 font-body text-bone">
        <PublicPageIntro
          eyebrow="Our achievements"
          title="The work."
          accent="The results."
          description="Explore our athletes’ achievements, competition results and milestones on the mat."
        />
        <AchievementSection />
        <Suspense fallback={null}>
          <CompetitionResultsSection />
        </Suspense>
      </main>
      <FooterSection />
    </>
  );
}

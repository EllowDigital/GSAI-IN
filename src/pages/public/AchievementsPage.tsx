import PublicPageIntro from '@/components/public/PublicPageIntro';
import React, { lazy, Suspense } from 'react';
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
      <div className="bg-ink-deep font-body text-bone">
        <PublicPageIntro
          scene="podium"
          eyebrow="Our achievements"
          ctaTo="/competitions"
          ctaLabel="See competitions"
          title="The work."
          accent="The results."
          description="Explore our athletes’ achievements, competition results and milestones on the mat."
        />
        <AchievementSection standalone />
        <Suspense fallback={null}>
          <CompetitionResultsSection />
        </Suspense>
      </div>
    </>
  );
}

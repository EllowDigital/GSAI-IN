import { ADDRESS, DIRECTIONS, PHONE } from '@/seo/identity';
import SeoContentSection from '@/components/home/SeoContentSection';
import PublicPageIntro from '@/components/public/PublicPageIntro';
import React from 'react';
import Seo from '@/components/seo/Seo';

export default function LocationLucknow() {
  return (
    <div className="min-h-dvh bg-ink-deep text-bone">
      <Seo page="/locations/lucknow" />

      <div className="public-page-container pt-4 sm:pt-7 pb-20 font-body text-bone">
        <PublicPageIntro
          scene="group"
          embedded
          eyebrow="Lucknow, Uttar Pradesh"
          title="Martial arts in"
          accent="Lucknow."
          description="Plan a visit to Indira Nagar, compare programs and find a training schedule that fits."
        />
        <section id="campus" className="grid gap-6 md:grid-cols-[1.4fr_1fr]">
          <div className="gs-card p-5 sm:p-8">
            <h2 className="text-2xl">Indira Nagar campus</h2>
            <p className="mt-4 text-bone/75 leading-relaxed">
              Train at our flagship Lucknow academy in Indira Nagar, Takrohi. We
              offer structured martial arts and fitness programs led by
              certified coaches. Students train in karate, taekwondo, MMA,
              boxing, kickboxing, self-defense, grappling, and conditioning.
            </p>
            <p className="mt-4 text-bone/75 leading-relaxed">
              Our Lucknow center focuses on skill development, discipline, and
              confidence for kids, teens, adults, and corporate teams. Join a
              supportive community with clear progression and practical
              coaching.
            </p>
          </div>
          <div className="gs-card p-5 sm:p-8">
            <h2 className="text-2xl">Visit the academy</h2>
            <address className="mt-3 not-italic text-bone/75">
              {ADDRESS}
            </address>
            <h2 className="mt-4 text-lg font-semibold text-bone">
              Plan your visit
            </h2>
            <p className="mt-2 text-bone/75 text-sm">
              Call{' '}
              <a href="tel:+916394135988" className="text-ember">
                {PHONE}
              </a>{' '}
              before visiting to confirm a trial or the next batch for your age
              group.
            </p>
            <a
              className="gs-btn-ghost mt-6"
              href={DIRECTIONS}
              target="_blank"
              rel="noopener noreferrer"
            >
              Get directions
            </a>
          </div>
        </section>
      </div>
      <SeoContentSection />
    </div>
  );
}

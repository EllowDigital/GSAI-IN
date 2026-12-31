import PublicPageIntro from '@/components/public/PublicPageIntro';
import React, { lazy, Suspense } from 'react';
import { Seo } from '@/components/seo/Seo';
import ContactSection from '@/components/home/ContactSection';

const LocationSection = lazy(() => import('@/components/home/LocationSection'));

export default function ContactPage() {
  return (
    <>
      <Seo page="/contact" />
      <div className="bg-ink-deep font-body text-bone">
        <PublicPageIntro
          eyebrow="Visit & connect"
          ctaTo="#message-form"
          ctaLabel="Send a message"
          title="Contact the"
          accent="academy."
          description="Ask about admissions, arrange a trial class or get help choosing a program."
        />
        <ContactSection standalone />
        <Suspense fallback={null}>
          <LocationSection />
        </Suspense>
      </div>
    </>
  );
}

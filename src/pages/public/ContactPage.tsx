import PublicPageIntro from '@/components/public/PublicPageIntro';
import React, { lazy, Suspense } from 'react';
import Navbar from '@/components/layout/Navbar';
import FooterSection from '@/components/layout/FooterSection';
import { Seo } from '@/components/seo/Seo';
import ContactSection from '@/components/home/ContactSection';

const LocationSection = lazy(() => import('@/components/home/LocationSection'));

export default function ContactPage() {
  return (
    <>
      <Seo
        title="Contact Us | Ghatak Sports Academy India — Lucknow"
        description="Get in touch with Ghatak Sports Academy India in Lucknow. Call, WhatsApp, email or visit our Indira Nagar and Matiyari centres for admissions and queries."
        canonical="/contact"
        keywords={[
          'contact GSAI',
          'martial arts academy Lucknow contact',
          'karate classes phone Lucknow',
        ]}
      />
      <Navbar />
      <main className="min-h-dvh bg-ink-deep pt-24 font-body text-bone">
        <PublicPageIntro
          eyebrow="Visit & connect"
          title="Your next chapter"
          accent="starts here."
          description="Speak with the academy about programs, admissions and finding a training path that fits you."
        />
        <ContactSection />
        <Suspense fallback={null}>
          <LocationSection />
        </Suspense>
      </main>
      <FooterSection />
    </>
  );
}

import React from 'react';
import Seo from '@/components/seo/Seo';
import Navbar from '@/components/layout/Navbar';
import FooterSection from '@/components/layout/FooterSection';
import { ACADEMY_CONTACT_EMAIL } from '@/config/contact';
import {
  buildFaqStructuredData,
  locationLucknowFaqs,
} from '@/utils/faqStructuredData';

const lucknowStructuredData = {
  '@context': 'https://schema.org',
  '@type': 'SportsActivityLocation',
  name: 'Ghatak Sports Academy India - Lucknow',
  url: 'https://ghataksportsacademy.com/locations/lucknow',
  image: 'https://ghataksportsacademy.com/assets/images/logo.webp',
  telephone: '+91 63941 35988',
  email: ACADEMY_CONTACT_EMAIL,
  address: {
    '@type': 'PostalAddress',
    streetAddress:
      'Badshah kheda, Takrohi Rd, nearby Balaji Chauraha, Indira Nagar',
    addressLocality: 'Lucknow',
    addressRegion: 'Uttar Pradesh',
    postalCode: '226028',
    addressCountry: 'IN',
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: 26.8467,
    longitude: 80.9462,
  },
  areaServed: ['Lucknow', 'Uttar Pradesh', 'India'],
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
      ],
      opens: '16:00',
      closes: '20:00',
    },
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Sunday'],
      opens: '07:00',
      closes: '11:00',
    },
  ],
  knowsAbout: [
    'Karate',
    'Taekwondo',
    'MMA',
    'Boxing',
    'Kickboxing',
    'Grappling',
    'Kalaripayattu',
    'Self-Defense',
    'Fitness',
  ],
  sameAs: [
    'https://instagram.com/ghataksportsacademy',
    'https://facebook.com/ghataksportsacademy',
    'https://x.com/ghataksportsacademy',
    'https://www.linkedin.com/company/ghataksportsacademy',
  ],
};

export default function LocationLucknow() {
  return (
    <div className="min-h-dvh bg-ink-deep text-bone">
      <Seo
        title="Martial Arts & Boxing Academy in Lucknow (Indira Nagar) | GSAI"
        description="Train at Ghatak Sports Academy India in Indira Nagar, Lucknow. Karate, Taekwondo, MMA, Boxing, Kickboxing, BJJ, Self-Defense & Fitness for kids, women and adults — open Mon–Sun."
        canonical="/locations/lucknow"
        image="/assets/images/logo.webp"
        imageAlt="Ghatak Sports Academy India - Lucknow"
        type="website"
        keywords={[
          'martial arts academy Lucknow',
          'karate classes Lucknow',
          'taekwondo classes Lucknow',
          'MMA training Lucknow',
          'boxing classes Lucknow',
          'kickboxing classes Lucknow',
          'self defense classes Lucknow',
          'BJJ Lucknow',
          'fitness training Lucknow',
          'Indira Nagar martial arts',
          'Takrohi martial arts',
        ]}
        structuredData={[
          lucknowStructuredData,
          buildFaqStructuredData(locationLucknowFaqs),
        ]}
      />

      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-16 sm:py-20 font-body text-bone">
        <section className="rounded-3xl border border-bone/10 bg-bone/5 p-8 sm:p-12 shadow-xl">
          <p className="text-xs uppercase tracking-widest text-ember">
            Lucknow, Uttar Pradesh
          </p>
          <h1 className="mt-3 text-3xl sm:text-4xl font-normal text-bone font-display uppercase">
            Ghatak Sports Academy India - Lucknow
          </h1>
          <p className="mt-4 text-bone/75 leading-relaxed">
            Train at our flagship Lucknow academy in Indira Nagar, Takrohi. We
            offer structured martial arts and fitness programs led by certified
            coaches. Students train in karate, taekwondo, MMA, boxing,
            kickboxing, self-defense, grappling, and conditioning.
          </p>
          <p className="mt-4 text-bone/75 leading-relaxed">
            Our Lucknow center focuses on skill development, discipline, and
            confidence for kids, teens, adults, and corporate teams. Join a
            supportive community with clear progression and practical coaching.
          </p>
          <div className="mt-6 rounded-2xl border border-ember/20 bg-ink-deep/40 p-5">
            <h2 className="text-lg font-semibold text-bone">Hours</h2>
            <p className="mt-2 text-bone/75 text-sm">
              Mon-Sat: 4:00 PM - 8:00 PM
              <br />
              Sun: 7:00 AM - 11:00 AM
            </p>
          </div>
        </section>
      </main>

      <FooterSection />
    </div>
  );
}

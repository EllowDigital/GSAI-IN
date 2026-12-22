import PublicPageIntro from '@/components/public/PublicPageIntro';
import React, { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import FooterSection from '@/components/layout/FooterSection';
import { Seo } from '@/components/seo/Seo';
import { Dumbbell, ShieldCheck, Users, MapPin } from 'lucide-react';

const LocationSection = lazy(() => import('@/components/home/LocationSection'));

const facilities = [
  {
    icon: Dumbbell,
    title: 'Matted Training Hall',
    desc: 'Spacious tatami-matted dojo for safe striking, grappling and sparring sessions.',
  },
  {
    icon: ShieldCheck,
    title: 'Padded Gear & Equipment',
    desc: 'Boxing bags, focus mitts, kick shields, BJJ gis and protective gear for every batch.',
  },
  {
    icon: Users,
    title: 'Small Batch Sizes',
    desc: 'Coach-to-student ratios that ensure personal attention and safe technique progression.',
  },
  {
    icon: MapPin,
    title: 'Two Lucknow Centres',
    desc: 'Indira Nagar (main) and Matiyari branch — both easily accessible by metro and bus.',
  },
];

export default function FacilitiesPage() {
  return (
    <>
      <Seo
        title="Our Facilities | Martial Arts Dojo & Training Centres in Lucknow"
        description="Tour the training facilities at Ghatak Sports Academy India — matted dojos, professional equipment, women-safe areas and two convenient Lucknow centres."
        canonical="/facilities"
        keywords={[
          'martial arts dojo Lucknow',
          'GSAI facilities',
          'training centre Indira Nagar',
        ]}
      />
      <Navbar />
      <main className="min-h-dvh bg-ink-deep pt-24 font-body text-bone">
        <PublicPageIntro
          eyebrow="Our facilities"
          title="Train with focus."
          accent="Move with confidence."
          description="Explore the academy’s training spaces, equipment and centres in Lucknow."
        />
        <section className="py-8 md:py-12 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {facilities.map((f) => (
              <article
                key={f.title}
                className="rounded-2xl border border-bone/10 bg-bone/5 p-6 hover:border-ember/40 transition-colors"
              >
                <f.icon className="w-8 h-8 text-ember" />
                <h2 className="mt-4 text-lg font-semibold text-bone">
                  {f.title}
                </h2>
                <p className="mt-2 text-sm text-bone/75">{f.desc}</p>
              </article>
            ))}
          </div>
          <div className="text-center mt-12">
            <Link
              to="/gallery"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-bone/20 text-bone hover:border-ember/60 transition"
            >
              See our facilities in the Gallery
            </Link>
          </div>
        </section>
        <Suspense fallback={null}>
          <LocationSection />
        </Suspense>
      </main>
      <FooterSection />
    </>
  );
}

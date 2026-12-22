import PublicPageIntro from '@/components/public/PublicPageIntro';
import React, { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import FooterSection from '@/components/layout/FooterSection';
import { Seo } from '@/components/seo/Seo';

const FounderSection = lazy(() => import('@/components/home/FounderSection'));
const TestimonialSection = lazy(
  () => import('@/components/home/TestimonialSection')
);

const coaches = [
  {
    name: 'Mr. Nitesh Yadav',
    role: 'Founder & Chief Instructor',
    bio: 'National-level martial artist with 15+ years of experience training champions across Karate, Taekwondo and self-defense disciplines.',
    specialties: ['Karate (Black Belt)', 'Self-Defense', 'Taekwondo'],
  },
  {
    name: 'Senior Boxing Coach',
    role: 'Boxing & Kickboxing',
    bio: 'Certified coach with state-level achievements, focused on technical sparring, conditioning and competition preparation.',
    specialties: ['Boxing', 'Kickboxing', 'Strength & Conditioning'],
  },
  {
    name: 'BJJ & MMA Coach',
    role: 'Grappling & Mixed Martial Arts',
    bio: 'IBJJF-aligned grappling instructor specialising in BJJ, ground game and complete MMA development for amateurs and competitors.',
    specialties: ['Brazilian Jiu-Jitsu', 'MMA', 'Wrestling Basics'],
  },
];

export default function CoachesPage() {
  return (
    <>
      <Seo
        title="Our Coaches | Certified Martial Arts Instructors in Lucknow — GSAI"
        description="Meet the certified, experienced coaches at Ghatak Sports Academy India — national champions and licensed instructors for Karate, Taekwondo, Boxing, BJJ and MMA in Lucknow."
        canonical="/coaches"
        keywords={[
          'martial arts coach Lucknow',
          'karate instructor Lucknow',
          'BJJ coach India',
          'GSAI coaches',
        ]}
      />
      <Navbar />
      <main className="min-h-dvh bg-ink-deep pt-24 font-body text-bone">
        <PublicPageIntro
          eyebrow="Our instructors"
          title="Guidance that builds"
          accent="your fighting spirit."
          description="Meet the instructors helping students develop technique, confidence and discipline."
        />
        <section className="py-8 md:py-12 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {coaches.map((c) => (
              <article
                key={c.name}
                className="rounded-2xl border border-bone/10 bg-bone/5 p-6 hover:border-ember/40 transition-colors"
              >
                <h2 className="text-xl font-semibold text-bone">{c.name}</h2>
                <p className="text-ember text-sm mt-1">{c.role}</p>
                <p className="text-bone/75 text-sm mt-4">{c.bio}</p>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {c.specialties.map((s) => (
                    <li
                      key={s}
                      className="text-xs px-2.5 py-1 rounded-full bg-bone/10 text-bone/75"
                    >
                      {s}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <div className="text-center mt-12">
            <Link
              to="/enroll"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-ember text-bone font-semibold shadow-lg hover:shadow-ember/40 transition"
            >
              Train with our coaches — Enroll today
            </Link>
          </div>
        </section>
        <Suspense fallback={null}>
          <FounderSection />
          <TestimonialSection />
        </Suspense>
      </main>
      <FooterSection />
    </>
  );
}

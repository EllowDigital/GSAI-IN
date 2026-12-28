import PublicPageIntro from '@/components/public/PublicPageIntro';
import React, { lazy, Suspense } from 'react';
import { ProgramIcon } from '@/components/icons/ProgramIcons';
import { Link } from 'react-router-dom';
import { Seo } from '@/components/seo/Seo';

const TestimonialSection = lazy(
  () => import('@/components/home/TestimonialSection')
);

const coaches = [
  {
    name: 'Mr. Nitesh Yadav',
    slug: 'karate',
    photo: '/assets/images/founder-720.webp',
    role: 'Founder & Chief Instructor',
    bio: 'National-level martial artist with 15+ years of experience training champions across Karate, Taekwondo and self-defense disciplines.',
    specialties: ['Karate (Black Belt)', 'Self-Defense', 'Taekwondo'],
  },
  {
    name: 'Senior Boxing Coach',
    slug: 'boxing',
    role: 'Boxing & Kickboxing',
    bio: 'Certified coach with state-level achievements, focused on technical sparring, conditioning and competition preparation.',
    specialties: ['Boxing', 'Kickboxing', 'Strength & Conditioning'],
  },
  {
    name: 'BJJ & MMA Coach',
    slug: 'grappling',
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
      <div className="bg-ink-deep font-body text-bone">
        <PublicPageIntro
          scene="class"
          eyebrow="Our instructors"
          title="Guidance that builds"
          accent="your fighting spirit."
          description="Meet the instructors helping students develop technique, confidence and discipline."
        />
        <section className="public-page-container pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {coaches.map((c) => (
              <article
                key={c.name}
                className="gs-card flex flex-col p-6 sm:p-8"
              >
                {c.photo ? (
                  <img
                    alt={c.name}
                    className="mb-6 size-20 rounded-full object-cover object-top"
                    src={c.photo}
                    width={80}
                    height={80}
                    decoding="async"
                  />
                ) : (
                  <div className="mb-6 flex size-20 items-center justify-center rounded-full bg-ember/10">
                    <ProgramIcon slug={c.slug} className="size-12 text-ember" />
                  </div>
                )}
                <h2 className="text-2xl font-semibold text-bone">{c.name}</h2>
                <p className="text-ember text-sm mt-1">{c.role}</p>
                <p className="text-bone/75 text-base leading-relaxed mt-4 flex-1">
                  {c.bio}
                </p>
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
            <Link to="/enroll" className="gs-btn">
              Train with our coaches — Enroll today
            </Link>
          </div>
        </section>
        <Suspense fallback={null}>
          <TestimonialSection />
        </Suspense>
      </div>
    </>
  );
}

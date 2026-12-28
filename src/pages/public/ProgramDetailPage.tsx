import { ProgramIcon } from '@/components/icons/ProgramIcons';
import { PracticeArc } from '@/components/icons/AcademyMarks';
import AcademyPhoto, {
  type AcademyScene,
} from '@/components/public/AcademyPhoto';
import { useParams, Link, Navigate } from 'react-router-dom';

import {
  ArrowLeft,
  Clock,
  Users,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';
import { programs } from '@/constants/programsData';
import InternalLinksBlock from '@/components/common/InternalLinksBlock';
import ProgramEnquiryForm from '@/components/home/ProgramEnquiryForm';
import ProgramTestimonials from '@/components/home/ProgramTestimonials';
import Seo from '@/components/seo/Seo';
import {
  buildFaqStructuredData,
  programsFaqs,
} from '@/utils/faqStructuredData';

const scenes: Partial<Record<string, AcademyScene>> = {
  karate: 'ritual',
  taekwondo: 'kick',
  boxing: 'guard',
  kickboxing: 'guard',
};

export default function ProgramDetail() {
  const { slug } = useParams<{ slug: string }>();
  const program = programs.find((p) => p.slug === slug);

  if (!program) return <Navigate to="/programs" replace />;

  const scene = scenes[program.slug];
  const otherPrograms = programs.filter((p) => p.slug !== slug).slice(0, 3);
  const programUrl = `https://ghataksportsacademy.com/programs/${program.slug}`;
  const programImage =
    'https://ghataksportsacademy.com/assets/images/social-preview.png';

  const productStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: `${program.title} Training Program`,
    description: program.fullDescription,
    category: 'Martial Arts Training Program',
    image: [programImage],
    brand: {
      '@type': 'Brand',
      name: 'Ghatak Sports Academy India',
    },
    url: programUrl,
  };

  const courseStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: `${program.title} Course`,
    description: program.fullDescription,
    provider: {
      '@type': 'Organization',
      name: 'Ghatak Sports Academy India',
      sameAs: 'https://ghataksportsacademy.com',
    },
    hasCourseInstance: {
      '@type': 'CourseInstance',
      courseMode: 'offline',
      location: {
        '@type': 'Place',
        name: 'Ghatak Sports Academy India, Lucknow',
      },
    },
  };

  return (
    <>
      <Seo
        title={`${program.title} Classes in Lucknow — ${program.ageGroup} | GSAI`}
        description={`${program.title} training in Lucknow at Ghatak Sports Academy India. ${program.fullDescription.slice(0, 120)}`}
        canonical={`/programs/${program.slug}`}
        keywords={[
          `${program.title} classes Lucknow`,
          `${program.title} training`,
          `${program.title} academy`,
          'Ghatak Sports Academy India',
          'martial arts Lucknow',
        ]}
        structuredData={[
          productStructuredData,
          courseStructuredData,
          buildFaqStructuredData(programsFaqs),
        ]}
      />

      <div className="bg-ink-deep font-body text-bone">
        <header className="public-page-container pb-10 pt-5 sm:pt-8">
          <Link
            to="/programs"
            className="inline-flex min-h-11 items-center gap-2 text-sm text-bone/75 hover:text-ember"
          >
            <ArrowLeft className="size-4" aria-hidden /> Back to programs
          </Link>
          <div className="mt-6 grid items-center gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
            <div>
              <div className="flex items-center gap-4">
                <span className="program-emblem">
                  <PracticeArc />
                  <ProgramIcon
                    slug={program.slug}
                    className="size-14 text-ember"
                  />
                </span>
                <span className="gs-tag">{program.category}</span>
              </div>
              <h1 className="mb-5 mt-4">{program.title}</h1>
              <p className="max-w-2xl leading-relaxed text-bone/75 sm:text-lg">
                {program.fullDescription}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  className="gs-btn"
                  to={'/enroll?program=' + encodeURIComponent(program.title)}
                >
                  Enroll in {program.title}
                </Link>
                <Link className="gs-btn-ghost" to="#contact">
                  Ask about a trial
                </Link>
              </div>
            </div>
            <div className="gs-card overflow-hidden">
              {scene && (
                <div className="photo-panel program-photo">
                  <AcademyPhoto scene={scene} priority />
                </div>
              )}
              <dl className="divide-y divide-bone/10 px-6 sm:px-8">
                {[
                  { Icon: Users, label: 'Age group', value: program.ageGroup },
                  { Icon: Clock, label: 'Duration', value: program.duration },
                  {
                    Icon: CalendarDays,
                    label: 'Training schedule',
                    value: program.schedule,
                  },
                ].map(({ Icon, label, value }) => (
                  <div key={label} className={scene ? 'py-4' : 'py-6'}>
                    <dt className="flex items-center gap-3 text-sm text-bone/70">
                      <Icon aria-hidden className="size-5 text-ember" />
                      {label}
                    </dt>
                    <dd className="ml-8 mt-2 font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </header>
        {/* Benefits + Level */}
        <section className="border-t border-bone/10 bg-ink py-12 md:py-16">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
              <div>
                <h2 className="text-2xl font-bold text-bone mb-6">
                  Key Benefits
                </h2>
                <ul className="space-y-4">
                  {program.benefits.map((b) => (
                    <li key={b} className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-ember flex-shrink-0 mt-0.5" />
                      <span className="text-bone/75">{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-col justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-bone mb-4">
                    Skill Level
                  </h2>
                  <span className="inline-block px-4 py-2 rounded-full bg-bone/5 border border-bone/10 text-ember font-bold text-lg">
                    {program.level}
                  </span>
                  <p className="text-bone/60 mt-4 leading-relaxed">
                    Our experienced instructors adapt every session to match
                    your current ability, ensuring safe progression and
                    consistent improvement.
                  </p>
                </div>

                <Link to="#contact" className="gs-link mt-5 self-start">
                  Enquire Now — Free Trial Class
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <ProgramTestimonials
          programSlug={program.slug}
          programTitle={program.title}
        />

        {/* Enquiry Form */}
        <ProgramEnquiryForm programTitle={program.title} />

        {/* Other Programs */}
        <section className="py-12 md:py-20 border-t border-bone/5">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl font-bold text-bone mb-8">
              Explore Other Programs
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {otherPrograms.map((p) => (
                <Link
                  key={p.slug}
                  to={`/programs/${p.slug}`}
                  aria-label={`Learn more about ${p.title}`}
                  className="group bg-bone/5 rounded-2xl p-6 border border-bone/10 hover:border-ember/30 transition-all hover:-translate-y-1"
                >
                  <ProgramIcon
                    slug={p.slug}
                    className="mb-3 h-12 w-12 text-ember"
                  />
                  <h3 className="text-bone font-bold text-lg group-hover:text-ember transition-colors mb-1">
                    {p.title}
                  </h3>
                  <p className="text-bone/60 text-sm mb-3">{p.desc}</p>
                  <span className="inline-flex items-center text-ember text-sm font-medium">
                    Learn more about {p.title}{' '}
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </span>
                </Link>
              ))}
            </div>

            <InternalLinksBlock
              title="Plan your next step"
              items={[
                {
                  to: `/enroll?program=${encodeURIComponent(program.title)}`,
                  label: 'Ghatak Sports Admission & Enroll',
                  description:
                    'Start your enrollment at Ghatak Sports Academy India. Apply now for admission.',
                },
                {
                  to: '/programs',
                  label: 'All Programs',
                  description:
                    'Return to the complete programs listing with category filters.',
                },
                {
                  to: '/events',
                  label: 'Academy Events',
                  description:
                    'Check upcoming workshops, gradings, and competition events.',
                },
                {
                  to: '/blogs',
                  label: 'Training Blog',
                  description:
                    'Read coaching insights, tips, and martial arts guides.',
                },
                {
                  to: '/contact',
                  label: 'Contact Academy',
                  description:
                    'Reach out for batch timings, trial classes, and enrolment.',
                },
                {
                  to: '/faq',
                  label: 'Programs & Admissions FAQ',
                  description:
                    'Answers about fees, age groups, trial classes, schedules and women-only batches.',
                },
              ]}
            />

            <div className="mt-10 rounded-2xl border border-ember/30 bg-ink p-6 md:p-8 text-center">
              <h3 className="text-xl md:text-2xl font-bold text-bone">
                Still have questions about {program.title}?
              </h3>
              <p className="mt-2 text-bone/75 text-sm md:text-base">
                Visit our Programs &amp; Admissions FAQ for fees, schedules,
                trial classes and eligibility.
              </p>
              <Link
                to="/faq"
                className="inline-flex mt-4 px-6 py-3 rounded-full bg-ember text-ember-foreground font-semibold"
              >
                Read the Programs &amp; Admissions FAQ
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}

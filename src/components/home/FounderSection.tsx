import React from 'react';
import { motion } from 'framer-motion';
import { SectionHeader } from '@/components/home/SectionHeader';

const founderImg = '/assets/images/founder-720.webp';

const stats = [
  { number: '12+', label: 'Years Experience' },
  { number: '1500+', label: 'Students Trained' },
];

export default function FounderSection() {
  return (
    <section
      id="founder"
      className="section-shell gs-section gs-section-alt"
      aria-labelledby="founder-heading"
    >
      <div className="section-stack">
        <SectionHeader
          eyebrow="Leadership"
          title="Meet Our"
          accent="Visionary Leader"
          headingId="founder-heading"
          description="Guiding champions with decades of martial arts mastery and unwavering dedication to excellence."
        />

        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
          <motion.div
            className="relative mx-auto w-full max-w-sm lg:col-span-5 lg:max-w-none"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
          >
            <div
              className="absolute -bottom-3 -right-3 h-full w-full rounded-md border border-ember sm:-bottom-4 sm:-right-4"
              aria-hidden="true"
            />
            <div className="relative aspect-[4/5] overflow-hidden rounded-md bg-ink-elevated">
              <img
                src={founderImg}
                alt="Mr. Nitesh Yadav - Founder & Director"
                width={720}
                height={900}
                className="h-full w-full object-cover object-top"
                loading="lazy"
                decoding="async"
              />
            </div>
          </motion.div>

          <motion.div
            className="lg:col-span-7"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <p className="gs-tag">Founder &amp; Director</p>
            <h3 className="gs-display mt-4 text-5xl leading-none text-bone sm:text-6xl">
              Mr. Nitesh Yadav
            </h3>

            <div className="mt-6 space-y-4 text-base leading-relaxed text-bone/65 sm:text-lg">
              <p>
                With a lifetime devoted to martial arts excellence, Mr. Nitesh
                Yadav{' '}
                <strong className="font-semibold text-bone">
                  inspires champions
                </strong>{' '}
                and empowers individuals to unlock their hidden potential
                through disciplined training and mentorship.
              </p>
              <p>
                His unwavering dedication as a mentor instills{' '}
                <strong className="font-semibold text-bone">
                  discipline, confidence, and resilience
                </strong>{' '}
                in every student who steps into the academy.
              </p>
            </div>

            <figure className="mt-8 border-l-2 border-ember pl-5 sm:pl-6">
              <blockquote className="text-lg italic leading-relaxed text-bone/85 sm:text-xl">
                "With decades of experience, I remain dedicated to the art of
                martial mastery and mentoring the champions of tomorrow."
              </blockquote>
              <figcaption className="mt-3 text-sm font-semibold uppercase tracking-widest text-ember">
                Mr. Nitesh Yadav
              </figcaption>
            </figure>

            <dl className="mt-8 grid grid-cols-2 gap-3 sm:gap-4">
              {stats.map((stat) => (
                <div key={stat.label} className="gs-card p-5 sm:p-6">
                  <dd className="gs-display text-5xl leading-none text-ember sm:text-6xl">
                    {stat.number}
                  </dd>
                  <dt className="mt-2 text-sm font-semibold uppercase tracking-widest text-bone/60">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>

            <p className="mt-8 text-base leading-relaxed text-bone/60">
              <span className="font-semibold text-ember">
                Champion values, lifelong growth:
              </span>{' '}
              Your journey to strength, honor, and self-mastery begins at{' '}
              <strong className="font-semibold text-bone">
                Ghatak Sports Academy India™
              </strong>
            </p>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

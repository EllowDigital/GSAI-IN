import { Link } from 'react-router-dom';
import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { SectionHeader } from '@/components/home/SectionHeader';

const features = [
  {
    title: 'Holistic Training',
    description:
      'Merging traditional martial arts with modern fitness for total self-improvement and mastery.',
  },
  {
    title: 'Values-Driven Growth',
    description:
      'Fostering respect, confidence, and personal excellence in every student who walks through our doors.',
  },
  {
    title: 'Empowerment for All',
    description:
      'Programs tailored for every age and skill level, guiding you on a journey of self-mastery.',
  },
];

const stats = [
  { number: '50+', label: 'Active Students' },
  { number: '5.0', label: 'Google Rating' },
  { number: '12+', label: 'Professional Programs' },
  { number: '2025', label: 'Established, March' },
];

export default function AboutSection() {
  return (
    <section
      id="about"
      role="region"
      aria-label="About Ghatak Sports Academy India"
      className="section-shell gs-section"
    >
      <div className="section-stack">
        <SectionHeader
          eyebrow="About Us"
          title="Where Tradition Meets"
          accent="Excellence"
          description="Empowering champions since inception through the transformative power of martial arts, personal development, and unwavering dedication to excellence."
        />

        <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
          <motion.div
            className="lg:col-span-7"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5 }}
          >
            <h3 className="gs-display text-3xl leading-none text-bone sm:text-4xl">
              Building Confident, Disciplined &amp; Skilled Individuals
            </h3>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-bone/65 sm:text-lg">
              At Ghatak Sports Academy India, we don't just teach martial arts –
              we transform lives. Our comprehensive approach combines ancient
              wisdom with modern training methods to create champions both
              inside and outside the dojo.
            </p>

            <ol className="mt-8 divide-y divide-ink-line/40 border-y border-ink-line/40">
              {features.map((feature, index) => (
                <li key={feature.title} className="flex gap-5 py-5 sm:gap-8">
                  <span className="gs-display w-10 shrink-0 text-3xl leading-none text-ember sm:text-4xl">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h4 className="text-lg font-semibold text-bone">
                      {feature.title}
                    </h4>
                    <p className="mt-1 leading-relaxed text-bone/60">
                      {feature.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </motion.div>

          <motion.div
            className="grid grid-cols-2 gap-3 self-start sm:gap-4 lg:col-span-5"
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            {stats.map((stat, index) => (
              <div
                key={stat.label}
                className={
                  index === 0
                    ? 'rounded-md bg-ember p-5 text-ember-foreground sm:p-7'
                    : 'gs-card p-5 sm:p-7'
                }
              >
                <div className="gs-display text-5xl leading-none sm:text-6xl">
                  {stat.number}
                </div>
                <div
                  className={
                    index === 0
                      ? 'mt-3 text-sm font-semibold uppercase tracking-widest'
                      : 'mt-3 text-sm font-semibold uppercase tracking-widest text-bone/60'
                  }
                >
                  {stat.label}
                </div>
              </div>
            ))}
            <div className="gs-card col-span-2 flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-7">
              <div>
                <h3 className="gs-display text-2xl leading-none text-bone sm:text-3xl">
                  Ready to Begin Your Journey?
                </h3>
                <p className="mt-2 text-sm text-bone/60">
                  Find the discipline that fits you.
                </p>
              </div>
              <Link to="/programs" className="gs-btn shrink-0">
                Explore Programs <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

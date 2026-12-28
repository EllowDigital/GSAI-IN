import React from 'react';
import { motion, Variants } from 'framer-motion';
import { ArrowRight, ArrowLeftRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { programs } from '@/constants/programsData';
import { ProgramIcon } from '@/components/icons/ProgramIcons';
import { SectionHeader } from '@/components/home/SectionHeader';

const containerVariants: Variants = {
  offscreen: {},
  onscreen: { transition: { staggerChildren: 0.05 } },
};

const cardVariants: Variants = {
  offscreen: { opacity: 0, y: 24 },
  onscreen: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function ProgramsSection() {
  return (
    <section id="programs" className="section-shell gs-section scroll-mt-24">
      <div className="section-stack">
        <SectionHeader
          eyebrow="Training Excellence"
          title="Programs &"
          accent="Training"
          description="Explore a diverse range of martial arts and fitness programs crafted to foster strength, confidence, and personal mastery for all ages and skill levels."
          action={
            <Link to="/programs" className="gs-link">
              View all programs <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />

        <motion.ul
          className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3"
          initial="offscreen"
          whileInView="onscreen"
          viewport={{ once: true, amount: 0.05 }}
          variants={containerVariants}
        >
          {programs.map((prog, index) => (
            <motion.li
              key={prog.slug}
              variants={cardVariants}
              className="gs-card group flex flex-col p-4 sm:p-6 lg:p-7"
            >
              <div className="flex items-start justify-between">
                <ProgramIcon
                  slug={prog.slug}
                  className="h-12 w-12 text-ember transition-transform duration-300 group-hover:-translate-y-1 sm:h-16 sm:w-16"
                />
                <span className="gs-display text-2xl leading-none text-bone/20 sm:text-3xl">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </div>

              <h3 className="gs-display mt-5 text-2xl leading-none text-bone sm:text-4xl">
                <Link
                  to={`/programs/${prog.slug}`}
                  aria-label={`Learn more about ${prog.title}`}
                  className="after:absolute after:inset-0 focus-visible:outline-none"
                >
                  {prog.title}
                </Link>
              </h3>
              <p className="mt-2 flex-grow text-sm leading-relaxed text-bone/60 sm:text-base">
                {prog.desc}
              </p>

              <div className="mt-4 hidden flex-wrap gap-2 sm:flex">
                <span className="gs-tag">{prog.category}</span>
                <span className="gs-tag">{prog.level}</span>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-ink-line/40 pt-4">
                <Link
                  to={`/enroll?program=${encodeURIComponent(prog.title)}`}
                  aria-label={`Enroll in ${prog.title}`}
                  className="gs-link relative z-10"
                >
                  Enroll
                </Link>
                <ArrowUpRight
                  className="h-5 w-5 text-bone/40 transition-colors group-hover:text-ember"
                  aria-hidden="true"
                />
              </div>
            </motion.li>
          ))}
        </motion.ul>

        <div className="mt-8 flex flex-wrap items-center gap-3 rounded-lg border border-ink-line/50 bg-ink-elevated/40 p-5">
          <p className="mr-auto text-sm text-bone/65">
            Not sure which discipline fits you?
          </p>
          <Link to="/program-finder" className="gs-link">
            Try the AI program finder <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center md:mt-14">
          <Link to="/contact" className="gs-btn">
            Start Your Journey Today
          </Link>
          <Link to="/programs" className="gs-btn-ghost">
            <ArrowLeftRight className="h-4 w-4" />
            Compare Programs
          </Link>
        </div>
      </div>
    </section>
  );
}

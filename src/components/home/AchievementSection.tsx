import { Link } from 'react-router-dom';
import React from 'react';
import { Award, Medal, Trophy, Star, Target, Crown } from 'lucide-react';
import { motion, Variants } from 'framer-motion';
import { SectionHeader } from '@/components/home/SectionHeader';

const achievements = [
  {
    icon: Trophy,
    title: 'National Championship Gold',
    description:
      'Anant Sahu secured gold with exceptional skill and dedication at the national level competition.',
    category: 'Championship',
    year: '2024',
  },
  {
    icon: Award,
    title: 'Best Technique Award',
    description:
      'Awarded for innovative technique and flawless execution in martial arts demonstration.',
    category: 'Excellence',
    year: '2025',
  },
  {
    icon: Medal,
    title: 'International Recognition',
    description:
      'Nitesh Yadav received global acclaim at a prestigious international martial arts competition.',
    category: 'Global',
    year: '2023',
  },
  {
    icon: Star,
    title: 'Rising Star Award',
    description:
      'Outstanding young talent recognition for exceptional performance and dedication to martial arts.',
    category: 'Youth',
    year: '2025',
  },
  {
    icon: Target,
    title: 'Precision Excellence',
    description:
      'Perfect score achievement in accuracy and precision during competitive martial arts evaluation.',
    category: 'Performance',
    year: '2025',
  },
  {
    icon: Crown,
    title: 'Academy Excellence',
    description:
      'Ghatak Sports Academy recognized as the leading martial arts training center in the region.',
    category: 'Institution',
    year: '2025',
  },
];

const stats = [
  { number: '50+', label: 'Awards Won' },
  { number: '15+', label: 'Championships' },
  { number: '200+', label: 'Competitions' },
  { number: '95%', label: 'Success Rate' },
];

const containerVariants: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.06 } },
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function AchievementSection() {
  return (
    <section
      id="achievements"
      className="section-shell gs-section gs-section-alt"
      aria-labelledby="achievements-heading"
    >
      <div className="section-stack">
        <SectionHeader
          eyebrow="Excellence & Recognition"
          title="Our"
          accent="Achievements"
          headingId="achievements-heading"
          description="Celebrating proud moments and milestones achieved by our dedicated athletes and academy, showcasing excellence in martial arts and character development."
        />

        <dl className="mb-10 grid grid-cols-2 border border-ink-line/40 md:mb-14 md:grid-cols-4">
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              className={`p-5 sm:p-7 ${index % 2 === 1 ? 'border-l border-ink-line/40' : ''} ${index > 1 ? 'border-t border-ink-line/40 md:border-t-0' : ''} ${index === 2 ? 'md:border-l' : ''}`}
            >
              <dd className="gs-display text-5xl leading-none text-ember sm:text-7xl">
                {stat.number}
              </dd>
              <dt className="mt-2 text-xs font-semibold uppercase tracking-widest text-bone/60 sm:text-sm">
                {stat.label}
              </dt>
            </div>
          ))}
        </dl>

        <motion.ul
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
          variants={containerVariants}
        >
          {achievements.map((achievement) => (
            <motion.li
              key={achievement.title}
              className="gs-card flex flex-col p-5 sm:p-7"
              variants={cardVariants}
            >
              <div className="flex items-start justify-between">
                <achievement.icon
                  className="h-9 w-9 text-ember"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <span className="gs-display text-4xl leading-none text-bone/20">
                  {achievement.year}
                </span>
              </div>
              <span className="gs-tag mt-6 self-start">
                {achievement.category}
              </span>
              <h3 className="gs-display mt-3 text-3xl leading-none text-bone">
                {achievement.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-bone/60 sm:text-base">
                {achievement.description}
              </p>
            </motion.li>
          ))}
        </motion.ul>

        <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center md:mt-14">
          <Link to="/contact" className="gs-btn">
            Join Our Champions
          </Link>
          <span className="text-sm text-bone/60 sm:text-base">
            Start your journey to excellence today
          </span>
        </div>
      </div>
    </section>
  );
}

import PublicPageIntro from '@/components/public/PublicPageIntro';
import { ProgramIcon } from '@/components/icons/ProgramIcons';
import React, { useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion, Variants, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Filter,
  Shield,
  Search,
  ArrowLeftRight,
} from 'lucide-react';
import { programs } from '@/constants/programsData';
import ProgramCompareDrawer from '@/components/home/ProgramCompareDrawer';
import Seo from '@/components/seo/Seo';
import {
  buildFaqStructuredData,
  programsFaqs,
} from '@/utils/faqStructuredData';

const containerVariants: Variants = {
  offscreen: {},
  onscreen: { transition: { staggerChildren: 0.08 } },
};

const cardVariants: Variants = {
  offscreen: { opacity: 0, y: 40 },
  onscreen: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', bounce: 0.4, duration: 0.6 },
  },
};

export default function AllProgramsPage() {
  const categories = useMemo(
    () => ['All', ...Array.from(new Set(programs.map((p) => p.category)))],
    []
  );
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [compareList, setCompareList] = useState<string[]>([]);

  const filtered = useMemo(() => {
    let result =
      activeCategory === 'All'
        ? programs
        : programs.filter((p) => p.category === activeCategory);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q)
      );
    }
    return result;
  }, [activeCategory, searchQuery]);

  const toggleCompare = useCallback((slug: string) => {
    setCompareList((prev) =>
      prev.includes(slug)
        ? prev.filter((s) => s !== slug)
        : prev.length >= 3
          ? prev
          : [...prev, slug]
    );
  }, []);

  return (
    <>
      <Seo
        title="All Martial Arts Programs in Lucknow — Karate, MMA, Boxing & More | GSAI"
        description="Browse every program at Ghatak Sports Academy India, Lucknow — Karate, Taekwondo, MMA, Boxing, Kickboxing, BJJ, Kalaripayattu, Self-Defense & Fitness. Filter, compare and enroll."
        canonical="/programs"
        keywords={[
          'martial arts programs Lucknow',
          'karate classes Lucknow',
          'MMA training Lucknow',
          'boxing academy Lucknow',
          'BJJ classes Lucknow',
          'self defense classes Lucknow',
        ]}
        structuredData={[buildFaqStructuredData(programsFaqs)]}
      />
      <div className="bg-ink-deep font-body text-bone">
        <PublicPageIntro
          eyebrow="Training programs"
          title="Find your discipline."
          accent="Build your strength."
          description="Explore martial arts and fitness training for your age, interests and experience. Compare your options or ask our AI program guide where to start."
        />
        <div
          className={`container mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10 ${compareList.length > 0 ? 'pb-28' : ''}`}
        >
          <div className="mb-8 flex flex-wrap items-center justify-center gap-4 rounded-xl border border-ink-line/50 bg-ink p-5 font-body text-bone">
            <p className="text-sm text-bone/65">
              Not sure where to start? Get guidance based on your age, interests
              and experience.
            </p>
            <Link to="/program-finder" className="gs-link">
              Try the AI program finder
            </Link>
          </div>

          {/* Search Bar */}
          <motion.div
            className="max-w-md mx-auto mb-8"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-bone/45" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search programs…"
                aria-label="Search programs"
                className="w-full bg-bone/5 border border-bone/10 rounded-full pl-11 pr-4 py-2.5 text-sm text-bone placeholder:text-bone/45 focus:outline-none focus:border-ember/50 focus:ring-1 focus:ring-ember/30 transition-all"
              />
            </div>
          </motion.div>

          {/* Category Filters */}
          <motion.div
            className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-12"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                aria-pressed={activeCategory === cat}
                className={`px-4 py-2 rounded-full text-sm font-semibold transition-all duration-300 border ${
                  activeCategory === cat
                    ? 'bg-ember text-bone border-transparent shadow-lg shadow-none'
                    : 'bg-bone/5 text-bone/60 border-bone/10 hover:border-ember/30 hover:text-ember'
                }`}
              >
                {cat === 'All' && (
                  <Filter className="w-3.5 h-3.5 inline mr-1.5" />
                )}
                {cat}
              </button>
            ))}
          </motion.div>

          <p
            className="mb-5 text-xs font-semibold uppercase tracking-widest text-bone/45"
            aria-live="polite"
          >
            {filtered.length} {filtered.length === 1 ? 'program' : 'programs'}{' '}
            to explore
          </p>
          {filtered.length === 0 && (
            <div className="mb-8 rounded-lg border border-ink-line/50 bg-ink p-8 text-center">
              <h2 className="font-display text-3xl text-bone">
                No matching programs
              </h2>
              <p className="mt-3 text-sm text-bone/60">
                Try another search or clear your filters to explore every
                discipline.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('All');
                }}
                className="gs-btn-ghost mt-5"
              >
                Clear filters
              </button>
            </div>
          )}
          {/* Grid */}
          <motion.div
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8"
            initial="offscreen"
            animate="onscreen"
            variants={containerVariants}
            key={activeCategory}
          >
            {filtered.map((prog) => {
              const isComparing = compareList.includes(prog.slug);
              return (
                <motion.div
                  key={prog.slug}
                  variants={cardVariants}
                  whileHover={{ y: -3 }}
                  className={`group relative bg-bone/5 backdrop-blur-md rounded-2xl shadow-xl p-6 lg:p-8 border overflow-hidden flex flex-col h-full transition-all hover:shadow-2xl hover:shadow-none ${
                    isComparing
                      ? 'border-ember/50 ring-1 ring-ember/30'
                      : 'border-bone/10 hover:border-ember/30'
                  }`}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-ember/10 via-transparent to-ember/10 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl" />
                  <div className="relative z-10 flex flex-col h-full">
                    <div className="flex items-start justify-between mb-4">
                      <div className="text-4xl sm:text-5xl transform group-hover:scale-110 transition-transform duration-300">
                        <ProgramIcon
                          slug={prog.slug}
                          className="h-14 w-14 text-ember"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleCompare(prog.slug)}
                          aria-label={`${isComparing ? 'Remove' : 'Add'} ${prog.title} ${isComparing ? 'from' : 'to'} comparison`}
                          aria-pressed={isComparing}
                          title={
                            isComparing
                              ? 'Remove from compare'
                              : 'Add to compare'
                          }
                          className={`min-h-11 min-w-11 flex items-center justify-center rounded-lg transition-all text-xs ${
                            isComparing
                              ? 'bg-ember/20 text-ember border border-ember/30'
                              : 'bg-bone/5 text-bone/45 border border-bone/10 hover:text-ember hover:border-ember/30'
                          }`}
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 py-1 bg-ember/10 text-ember text-xs font-bold uppercase tracking-wider rounded-full border border-ember/20">
                          {prog.category}
                        </span>
                      </div>
                    </div>
                    <h3 className="font-display text-4xl font-normal text-bone transition-colors mb-2">
                      {prog.title}
                    </h3>
                    <p className="text-bone/60 text-sm leading-relaxed mb-3 flex-grow">
                      {prog.desc}
                    </p>
                    <div className="text-xs text-bone/45 mb-1">
                      <span className="text-bone/75">{prog.ageGroup}</span> ·{' '}
                      <span className="text-bone/75">{prog.duration}</span>
                    </div>
                    <div className="flex justify-between items-center text-xs text-bone/45 font-medium mb-5 pt-3 border-t border-bone/10">
                      <span>Level:</span>
                      <span className="text-bone/75 font-bold bg-bone/5 px-2 py-0.5 rounded">
                        {prog.level}
                      </span>
                    </div>
                    <Link
                      to={`/programs/${prog.slug}`}
                      aria-label={`Learn more about ${prog.title}`}
                      className="gs-btn w-full justify-center gap-2 py-2.5"
                    >
                      Learn more about {prog.title} →
                    </Link>
                    <Link
                      to={`/enroll?program=${encodeURIComponent(prog.title)}`}
                      aria-label={`Enroll in ${prog.title}`}
                      className="gs-link mt-2 flex min-h-11 items-center justify-center"
                    >
                      Enroll in {prog.title}
                    </Link>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>

        {/* Compare Drawer */}
        <AnimatePresence>
          <ProgramCompareDrawer
            selected={compareList}
            onRemove={(slug) =>
              setCompareList((prev) => prev.filter((s) => s !== slug))
            }
            onClear={() => setCompareList([])}
          />
        </AnimatePresence>
      </div>
    </>
  );
}

import PresenterFilm from '@/components/public/PresenterFilm';
import PublicPageIntro from '@/components/public/PublicPageIntro';
import { ProgramCard } from '@/components/public/ProgramCard';
import { useState, useMemo, useCallback } from 'react';
import { Search } from 'lucide-react';
import { programs } from '@/constants/programsData';
import ProgramCompareDrawer from '@/components/home/ProgramCompareDrawer';
import Seo from '@/components/seo/Seo';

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
      const q = searchQuery.trim().toLowerCase();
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
      <Seo page="/programs" />
      <div className="bg-ink-deep font-body text-bone">
        <PublicPageIntro
          scene="guard"
          ctaTo="/program-finder"
          ctaLabel="Try the AI program finder"
          eyebrow="Training programs"
          title="Martial arts & fitness"
          accent="in Lucknow."
          description="Compare karate, taekwondo, boxing, MMA and more by age, experience and schedule. Select up to three programs or ask the guide where to start."
        />
        <div
          className={
            'public-page-container ' + (compareList.length ? 'pb-44' : 'pb-16')
          }
        >
          <section
            className="presenter-feature"
            aria-labelledby="beginner-video-title"
          >
            <div>
              <p className="gs-eyebrow">New to training?</p>
              <h2 id="beginner-video-title" className="gs-title mt-4">
                Don’t pick a sport.
                <span className="block text-ember">Pick a goal.</span>
              </h2>
              <p className="mt-4 leading-relaxed text-bone/75">
                See where karate, kickboxing and self-defence fit when you’re
                starting from zero.
              </p>
            </div>
            <div>
              <PresenterFilm
                name="Best start for beginners"
                src="/assets/videos/best-start-for-beginners.mp4"
                poster="/assets/videos/best-start-for-beginners-poster.webp"
              />
              <p className="presenter-feature-note">
                24 seconds · English with captions · AI-generated presenter and
                scenes
              </p>
            </div>
          </section>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="relative w-full sm:max-w-sm">
              <Search
                className="pointer-events-none absolute left-4 top-4 size-4 text-bone/65"
                aria-hidden
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search programs"
                aria-label="Search programs"
                className="w-full pl-11 pr-4"
              />
            </div>
            <p className="text-sm text-bone/70" role="status">
              {filtered.length} {filtered.length === 1 ? 'program' : 'programs'}{' '}
              ·{' '}
              {compareList.length === 3 ? 'Comparison full' : 'Compare up to 3'}
            </p>
          </div>
          <div
            aria-label="Filter programs by category"
            role="group"
            className="mt-4 mb-7 flex flex-wrap gap-2"
          >
            {categories.map((cat) => (
              <button
                type="button"
                key={cat}
                onClick={() => setActiveCategory(cat)}
                aria-pressed={activeCategory === cat}
                className="min-h-11 rounded-full border border-bone/20 px-3.5 text-sm font-medium text-bone/80 transition-colors hover:border-ember/60 aria-pressed:bg-bone aria-pressed:text-ink-deep"
              >
                {cat}
              </button>
            ))}
          </div>
          {filtered.length === 0 ? (
            <div className="gs-card p-8 text-center">
              <h2 className="text-2xl">No matching programs</h2>
              <p className="mt-3 text-bone/70">
                Try another search or clear your filters to explore every
                discipline.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('All');
                }}
                className="gs-btn-ghost mt-6"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((program) => (
                <ProgramCard
                  key={program.slug}
                  program={program}
                  selected={compareList.includes(program.slug)}
                  limitReached={compareList.length >= 3}
                  onCompare={toggleCompare}
                />
              ))}
            </div>
          )}
        </div>

        <ProgramCompareDrawer
          selected={compareList}
          onRemove={(slug) =>
            setCompareList((prev) => prev.filter((s) => s !== slug))
          }
          onClear={() => setCompareList([])}
        />
      </div>
    </>
  );
}

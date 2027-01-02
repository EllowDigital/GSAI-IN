import { PublicSkeleton } from '@/components/public/PublicLoading';
import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BookOpenText,
  CalendarDays,
  Images,
  Newspaper,
  Trophy,
} from 'lucide-react';

const loaders = [
  () => import('./GallerySection'),
  () => import('./EventsSection'),
  () => import('./UpcomingCompetitionsSection'),
  () => import('./NewsSection'),
  () => import('./BlogNewsSection'),
];

const feeds = [
  { label: 'Gallery', Icon: Images, component: lazy(loaders[0]) },
  { label: 'Events', Icon: CalendarDays, component: lazy(loaders[1]) },
  { label: 'Competitions', Icon: Trophy, component: lazy(loaders[2]) },
  { label: 'News', Icon: Newspaper, component: lazy(loaders[3]) },
  { label: 'Blog', Icon: BookOpenText, component: lazy(loaders[4]) },
];

export default function AcademyUpdates() {
  const [selected, setSelected] = useState(0);
  const Feed = feeds[selected].component;
  return (
    <section
      aria-labelledby="updates-heading"
      className="section-shell gs-section gs-section-alt home-updates"
    >
      <div className="section-stack">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <p className="gs-eyebrow mb-4">Our community</p>
            <h2 className="gs-title" id="updates-heading">
              Academy <span className="text-ember">updates.</span>
            </h2>
          </div>
          <Link to="/achievements" className="gs-link">
            Student achievements <ArrowUpRight aria-hidden className="size-4" />
          </Link>
        </div>
        <div
          role="group"
          aria-label="Choose an academy update"
          className="feed-chooser"
        >
          {feeds.map(({ label, Icon }, index) => (
            <button
              type="button"
              key={label}
              aria-pressed={index === selected}
              aria-controls="academy-feed"
              onMouseEnter={() => void loaders[index]()}
              onFocus={() => void loaders[index]()}
              onClick={() => setSelected(index)}
            >
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <div
          id="academy-feed"
          role="region"
          aria-label={feeds[selected].label}
          className="academy-feed"
        >
          <Suspense
            fallback={
              <PublicSkeleton
                label={feeds[selected].label}
                layout={selected === 0 ? 'mosaic' : 'cards'}
              />
            }
          >
            <Feed />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

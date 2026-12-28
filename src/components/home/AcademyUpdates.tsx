import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

const feeds = [
  { label: 'Gallery', component: lazy(() => import('./GallerySection')) },
  { label: 'Events', component: lazy(() => import('./EventsSection')) },
  {
    label: 'Competitions',
    component: lazy(() => import('./UpcomingCompetitionsSection')),
  },
  { label: 'News', component: lazy(() => import('./NewsSection')) },
  { label: 'Blog', component: lazy(() => import('./BlogNewsSection')) },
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
              Life at <span className="text-ember">GSAI.</span>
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
          {feeds.map(({ label }, index) => (
            <button
              type="button"
              key={label}
              aria-pressed={index === selected}
              aria-controls="academy-feed"
              onClick={() => setSelected(index)}
            >
              {label}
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
              <div
                className="gs-card grid min-h-60 place-items-center text-bone/75"
                role="status"
              >
                Loading {feeds[selected].label.toLowerCase()}…
              </div>
            }
          >
            <Feed />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

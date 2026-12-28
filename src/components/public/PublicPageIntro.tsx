import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight } from 'lucide-react';

export default function PublicPageIntro({
  eyebrow,
  title,
  accent,
  description,
  embedded = false,
  ctaTo = '/enroll',
  ctaLabel = 'Start your journey',
}: {
  eyebrow: string;
  title: string;
  accent: string;
  description: string;
  embedded?: boolean;
  ctaTo?: string;
  ctaLabel?: string;
}) {
  return (
    <header
      className={
        embedded
          ? 'public-page-intro mb-8 font-body text-bone sm:mb-12'
          : 'public-page-intro public-page-container pb-8 pt-9 font-body text-bone sm:pb-12 sm:pt-14'
      }
    >
      {
        <nav
          aria-label="Breadcrumb"
          className="mb-8 flex items-center gap-2 text-xs text-bone/45"
        >
          <Link to="/" className="transition-colors hover:text-ember">
            Home
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span aria-current="page">{eyebrow}</span>
        </nav>
      }
      <div className="grid gap-6 border-b border-ink-line/50 pb-8 lg:grid-cols-[1.2fr_1fr] lg:items-end lg:gap-12">
        <div>
          <p className="gs-eyebrow mb-5">{eyebrow}</p>
          <h1 className="gs-title">
            {title}
            <br />
            <span className="text-ember">{accent}</span>
          </h1>
        </div>
        <div>
          <p className="max-w-xl text-base leading-relaxed text-bone/60">
            {description}
          </p>
          <Link to={ctaTo} className="gs-link mt-5">
            {ctaLabel} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}

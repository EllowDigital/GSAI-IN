import AcademyPhoto, { type AcademyScene } from './AcademyPhoto';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight } from 'lucide-react';

type IntroProps = {
  eyebrow: string;
  title: string;
  accent: string;
  description: string;
  scene?: AcademyScene;
  embedded?: boolean;
  ctaTo?: string;
  ctaLabel?: string;
};

export default function PublicPageIntro({
  eyebrow,
  title,
  accent,
  description,
  scene,
  embedded = false,
  ctaTo = '/enroll',
  ctaLabel = 'Start your journey',
}: IntroProps) {
  return (
    <header
      className={
        embedded
          ? 'public-page-intro mb-7 sm:mb-10'
          : 'public-page-intro public-page-container pb-7 pt-4 sm:pb-10 sm:pt-7'
      }
    >
      <nav aria-label="Breadcrumb" className="intro-crumb">
        <Link to="/">Home</Link>
        <ChevronRight aria-hidden className="size-3.5" />
        <span aria-current="page">{eyebrow}</span>
      </nav>
      <div className={scene ? 'intro-body intro-visual' : 'intro-body'}>
        <h1 className="gs-title">
          {title} <span className="block text-ember">{accent}</span>
        </h1>
        <div>
          <p className="intro-copy">{description}</p>
          <Link to={ctaTo} className="gs-link mt-2">
            {ctaLabel} <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
        {scene && (
          <div className="photo-panel intro-photo">
            <AcademyPhoto scene={scene} priority />
          </div>
        )}
      </div>
    </header>
  );
}

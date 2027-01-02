import { ArrowRight, ArrowUpRight, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { programs } from '@/constants/programsData';
import { ProgramIcon } from '@/components/icons/ProgramIcons';
import AcademyPhoto from '@/components/public/AcademyPhoto';

export default function ProgramsSection() {
  return (
    <section
      id="programs"
      aria-labelledby="training-heading"
      className="section-shell gs-section"
    >
      <div className="section-stack training-finder">
        <div className="training-cover photo-panel">
          <AcademyPhoto scene="guard" />
          <div className="training-caption">
            <p className="gs-eyebrow">Training programs</p>
            <h2 className="gs-title" id="training-heading">
              Choose your <span className="block text-ember">discipline.</span>
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-bone/80">
              {programs.length} structured programs for children, teens and
              adults — from traditional martial arts to combat conditioning.
            </p>
            <Link to="/programs" className="gs-btn-ghost mt-5">
              Compare programs <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
        <div className="flex flex-col gap-5">
          <ul className="discipline-grid">
            {programs.map(({ slug, title, desc }) => (
              <li key={slug}>
                <Link
                  className="discipline-link gs-card"
                  to={'/programs/' + slug}
                >
                  <ProgramIcon slug={slug} className="text-ember" />
                  <span className="discipline-copy">
                    <span className="discipline-title">{title}</span>
                    <small className="discipline-desc">{desc}</small>
                  </span>
                  <ArrowUpRight aria-hidden className="go-to-program" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="gs-card flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-sm">
            <p className="flex items-center gap-2.5 text-bone/85">
              <Compass aria-hidden className="size-4 shrink-0 text-ember" />
              <span>Not sure which class fits your age or goals?</span>
            </p>
            <Link to="/program-finder" className="gs-link">
              Try the AI program finder{' '}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

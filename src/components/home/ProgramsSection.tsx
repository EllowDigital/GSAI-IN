import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { programs } from '@/constants/programsData';
import { ProgramIcon } from '@/components/icons/ProgramIcons';
import AcademyPhoto from '@/components/public/AcademyPhoto';

export default function ProgramsSection() {
  return (
    <section
      id="programs"
      aria-labelledby="training-heading"
      className="section-shell gs-section gs-section-alt"
    >
      <div className="section-stack training-finder">
        <div className="training-cover photo-panel">
          <AcademyPhoto scene="guard" />
          <div className="training-caption">
            <p className="gs-eyebrow">Training programs</p>
            <h2 className="gs-title" id="training-heading">
              Choose your <span className="block text-ember">discipline.</span>
            </h2>
            <Link to="/programs" className="gs-btn-ghost mt-6">
              Compare programs <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
        <div className="flex flex-col gap-5">
          <ul className="discipline-grid">
            {programs.map(({ slug, title }) => (
              <li key={slug}>
                <Link
                  className="discipline-link gs-card"
                  to={'/programs/' + slug}
                >
                  <ProgramIcon slug={slug} className="text-ember" />
                  <span>{title}</span>
                  <ArrowUpRight aria-hidden className="go-to-program" />
                </Link>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-x-3 text-sm text-bone/75">
            <p>Not sure where to start?</p>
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

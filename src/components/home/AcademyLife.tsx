import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import AcademyPhoto from '@/components/public/AcademyPhoto';
import PresenterFilm from '@/components/public/PresenterFilm';
import { AcademyMark } from '@/components/icons/AcademyMarks';

export function AcademyLife() {
  return (
    <section
      className="section-shell gs-section gs-section-alt academy-life"
      aria-labelledby="life-title"
    >
      <div className="section-stack">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="gs-eyebrow mb-4">Beyond the technique</p>
            <h2 id="life-title" className="gs-title">
              Different journeys.
              <br />
              <span className="text-ember">One academy.</span>
            </h2>
          </div>
          <p className="max-w-md text-bone/75 leading-relaxed">
            The practice is personal. The journey is shared. Discover the
            people, places and moments that make academy life more than time on
            the mat.
          </p>
        </div>
        <div className="life-mosaic">
          <figure className="life-photo life-photo-main">
            <AcademyPhoto scene="group" />
            <figcaption>
              <span className="gs-eyebrow">01 / Belong</span>
              <h3>A place to grow together.</h3>
            </figcaption>
          </figure>
          <figure className="life-photo">
            <AcademyPhoto scene="field" />
            <figcaption>
              <span className="gs-eyebrow">02 / Move</span>
              <h3>Training beyond four walls.</h3>
            </figcaption>
          </figure>
          <Link to="/gallery" className="life-gallery-link">
            <svg
              className="life-gallery-art"
              viewBox="0 0 180 180"
              fill="none"
              aria-hidden="true"
              focusable="false"
            >
              <rect
                x="32"
                y="24"
                width="108"
                height="130"
                rx="10"
                transform="rotate(12 86 89)"
              />
              <rect
                x="24"
                y="30"
                width="108"
                height="130"
                rx="10"
                transform="rotate(-8 78 95)"
              />
              <rect
                x="32"
                y="34"
                width="108"
                height="130"
                rx="10"
                className="life-gallery-front"
              />
              <path d="M43 125L67 96L87 114L107 88L129 125M43 136H129" />
              <circle cx="64" cy="65" r="9" />
              <path d="M118 48H130M124 42V54" />
            </svg>
            <span className="gs-eyebrow">The academy, in moments</span>
            <span className="life-gallery-title">
              See our
              <br />
              story unfold.
            </span>
            <span className="life-gallery-action">
              Explore the gallery{' '}
              <ArrowUpRight className="size-5" aria-hidden="true" />
            </span>
          </Link>
        </div>
        <div className="life-values">
          {[
            {
              kind: 'belt' as const,
              title: 'Respect the practice.',
              text: 'Small habits. Consistent effort. A willingness to learn.',
            },
            {
              kind: 'study' as const,
              title: 'Learn together.',
              text: 'Listen, practice and support the person beside you.',
            },
            {
              kind: 'aim' as const,
              title: 'Find your next step.',
              text: 'Focus on your own progress, one movement at a time.',
            },
          ].map(({ kind, title, text }) => (
            <div key={kind} className="flex gap-4">
              <AcademyMark
                kind={kind}
                className="size-12 shrink-0 text-ember"
              />
              <div>
                <h3 className="font-display text-2xl">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-bone/70">
                  {text}
                </p>
              </div>
            </div>
          ))}
        </div>
        <Link to="/members" className="gs-link">
          Meet the people behind the academy{' '}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

export function FirstSessionStory() {
  return (
    <section
      className="section-shell gs-section first-session-story"
      aria-labelledby="first-session-title"
    >
      <div className="section-stack first-session-grid">
        <div className="first-session-film">
          <p className="gs-eyebrow">Your first class, in 22 seconds</p>
          <p className="first-session-quote font-display">
            Every journey starts
            <span className="block text-ember">with showing up.</span>
          </p>
          <PresenterFilm
            name="Your first class"
            src="/assets/videos/your-first-class.mp4"
            poster="/assets/videos/your-first-class-poster.webp"
          />
          <p className="first-session-note">
            English with captions · AI-generated presenter and scenes
          </p>
        </div>
        <div className="first-session-copy">
          <p className="gs-eyebrow mb-4">From curious to committed</p>
          <h2 id="first-session-title" className="gs-title">
            Your first step.
            <br />
            <span className="text-ember">Not your final form.</span>
          </h2>
          <p className="mt-5 text-bone/75 leading-relaxed">
            You don’t need to have it all figured out. Start with your
            interests, explore your options and speak with the academy about the
            right place to begin.
          </p>
          <ol className="first-session-steps">
            {[
              {
                title: 'Find your discipline.',
                text: 'Compare programs or use our AI finder to explore options for your age and experience.',
              },
              {
                title: 'Talk it through.',
                text: 'Ask the academy about class timings, fees and what to bring before your first visit.',
              },
              {
                title: 'Take the next step.',
                text: 'Submit your admission request. The academy will confirm suitability and guide you through enrolment.',
              },
            ].map(({ title, text }, i) => (
              <li key={title}>
                <span aria-hidden="true">0{i + 1}</span>
                <div>
                  <h3 className="font-display text-2xl">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-bone/70">
                    {text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-3">
            <Link to="/program-finder" className="gs-btn">
              Find my program{' '}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link to="/contact" className="gs-btn-ghost">
              Speak with the academy
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

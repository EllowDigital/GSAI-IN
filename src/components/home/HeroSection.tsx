import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  MapPin,
  Play,
  X,
} from 'lucide-react';
import { PracticeArc, RankStripes } from '@/components/icons/AcademyMarks';
import { ProgramIcon } from '@/components/icons/ProgramIcons';
import AcademyPhoto from '@/components/public/AcademyPhoto';
import { programs } from '@/constants/programsData';
import '@/styles/hero.css';

function AcademyFilm() {
  const dialog = useRef<HTMLDialogElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  function play() {
    dialog.current?.showModal();
    // Native playback keeps captions, volume and fullscreen controls on touch screens.
    void player.current?.play().catch(() => {
      /* Native controls remain available. */
    });
  }
  return (
    <>
      <button
        type="button"
        className="academy-film"
        aria-haspopup="dialog"
        aria-label="Play academy video"
        onClick={play}
      >
        <span>
          <Play className="size-4 fill-current" aria-hidden />
        </span>
        Inside the academy
      </button>
      <dialog
        ref={dialog}
        className="film-player"
        aria-labelledby="film-title"
        onClose={() => player.current?.pause()}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-3">
          <h2 id="film-title" className="text-lg">
            Inside the academy
          </h2>
          <button
            type="button"
            aria-label="Close academy video"
            className="grid size-11 place-items-center rounded-full bg-bone/10 hover:bg-bone/20"
            onClick={() => dialog.current?.close()}
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {failed ? (
          <p role="alert" className="px-5 pb-6">
            The video is unavailable.{' '}
            <Link className="gs-link" to="/gallery">
              Visit the gallery
            </Link>
          </p>
        ) : (
          <video
            ref={player}
            controls
            playsInline
            loop
            preload="none"
            src="/assets/hero/intro.mp4"
            aria-label="Ghatak Sports Academy India highlights"
            onError={() => setFailed(true)}
          />
        )}
        <div className="p-5">
          <p className="text-sm text-bone/70">
            More than a workout. A place to find your fighting spirit.
          </p>
          <Link to="/about" className="gs-link">
            Meet the academy <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        </div>
      </dialog>
    </>
  );
}

const paths = [
  {
    url: '/programs',
    label: 'Find your discipline',
    title: programs.length + ' training programs',
    icon: <ProgramIcon slug="karate" className="size-9" />,
  },
  {
    url: '/program-finder',
    label: 'Not sure where to start?',
    title: 'Find your program',
    icon: <Compass />,
  },
  {
    url: '/facilities',
    label: 'Come see for yourself',
    title: 'Explore our facilities',
    icon: <MapPin />,
  },
];
export default function HeroSection() {
  return (
    <section id="hero" aria-labelledby="academy-title" className="academy-hero">
      <div className="hero-scene">
        <div className="hero-motion-mark" aria-hidden="true">
          <PracticeArc />
          <span>Focus · Practice · Progress</span>
        </div>
        <img
          srcSet="/assets/hero/karate-960.webp 960w, /assets/hero/karate-1902.webp 1902w"
          sizes="(max-width: 640px) 190vw, 100vw"
          src="/assets/hero/karate-1902.webp"
          width="1902"
          height="827"
          alt="A karate practitioner extending a straight punch"
          {...{ fetchpriority: 'high' }}
        />
        <div className="public-page-container hero-copy">
          <p className="gs-eyebrow">
            <RankStripes /> Ghatak Sports Academy India
          </p>
          <h1 id="academy-title">
            Martial arts <br />
            in Lucknow.
            <br />
            <span>
              Train with <br />
              purpose.
            </span>
          </h1>
          <p className="hero-description">
            Explore karate, taekwondo, boxing and MMA classes for children,
            teens and adults. Compare training times or ask a coach about your
            first session.
          </p>
          <div className="hero-actions">
            <Link to="/enroll" className="gs-btn">
              Apply for admission <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link to="/programs" className="gs-btn-ghost">
              Explore programs
            </Link>
          </div>
          <div className="hero-meta">
            <Link
              to="/locations/lucknow"
              className="inline-flex min-h-11 items-center gap-2 hover:text-ember"
            >
              <MapPin aria-hidden className="size-4 text-ember" />
              Lucknow, India
            </Link>
            <span>Martial arts · Fitness · Self-defence</span>
          </div>
          <AcademyFilm />
        </div>
      </div>
      <div className="hero-story-strip public-page-container">
        <div className="hero-story-note">
          <RankStripes />
          <p>
            More than a sport.
            <br />
            <span>A way to move through life.</span>
          </p>
        </div>
        <Link to="/about" className="hero-story-photo">
          <AcademyPhoto scene="ritual" sizes="(max-width: 760px) 45vw, 220px" />
          <span>
            Discipline <ArrowUpRight aria-hidden="true" className="size-4" />
          </span>
        </Link>
        <Link to="/gallery" className="hero-story-photo">
          <AcademyPhoto scene="team" sizes="(max-width: 760px) 45vw, 220px" />
          <span>
            Community <ArrowUpRight aria-hidden="true" className="size-4" />
          </span>
        </Link>
      </div>
      <nav
        aria-label="Explore the academy"
        className="hero-paths public-page-container"
      >
        {paths.map(({ url, label, title, icon }) => (
          <Link to={url} key={url}>
            <span aria-hidden className="shrink-0 text-ember">
              {icon}
            </span>
            <span>
              <small>{label}</small>
              {title}
            </span>
            <ArrowUpRight aria-hidden className="ml-auto size-5 shrink-0" />
          </Link>
        ))}
      </nav>
    </section>
  );
}

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  MapPin,
  Pause,
  Play,
  Volume2,
  VolumeX,
  Sparkles,
} from 'lucide-react';
import { ProgramIcon } from '@/components/icons/ProgramIcons';
import { programs } from '@/constants/programsData';

export default function HeroSection() {
  const video = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(true);
  const [failed, setFailed] = useState(false);
  const userPaused = useRef(false);
  const poster = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const player = video.current;
    const image = poster.current;
    if (!player || !image || failed) return;
    const connection = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection;
    const auto =
      !connection?.saveData &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let visible = typeof IntersectionObserver === 'undefined';
    const syncPlayback = () => {
      if (!visible || document.hidden) {
        player.pause();
      } else if (
        auto &&
        image.complete &&
        !userPaused.current &&
        player.paused
      ) {
        // A blocked autoplay still leaves the Play button available.
        void player.play().catch(() => {});
      }
    };
    const observer = visible
      ? null
      : new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          syncPlayback();
        });
    observer?.observe(player);
    image.addEventListener('load', syncPlayback);
    image.addEventListener('error', syncPlayback);
    document.addEventListener('visibilitychange', syncPlayback);
    if (visible) syncPlayback();
    return () => {
      observer?.disconnect();
      image.removeEventListener('load', syncPlayback);
      image.removeEventListener('error', syncPlayback);
      document.removeEventListener('visibilitychange', syncPlayback);
    };
  }, [failed]);

  const togglePlayback = async () => {
    const player = video.current;
    if (!player) return;
    userPaused.current = !player.paused;
    if (userPaused.current) {
      player.pause();
    } else {
      try {
        await player.play();
      } catch {
        setPaused(true);
      }
    }
  };
  return (
    <section
      id="hero"
      aria-label="Welcome to Ghatak Sports Academy"
      className="relative overflow-hidden bg-ink-deep px-4 pb-6 pt-28 font-body text-bone sm:px-6 lg:pt-32"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-ink-line/50 pb-4 text-[10px] font-semibold uppercase tracking-[0.2em] sm:text-xs">
          <span className="flex items-center gap-2 text-bone/60">
            <MapPin className="h-3.5 w-3.5 text-ember" /> Lucknow, India
          </span>
          <span className="text-bone/65">
            Martial arts · Fitness · Self-defence
          </span>
        </div>
        <div className="grid overflow-hidden rounded-lg border border-ink-line/50 lg:min-h-[590px] lg:grid-cols-[1.05fr_1fr]">
          <div className="relative flex flex-col justify-center bg-ink px-6 py-9 sm:px-10 sm:py-14 lg:px-12">
            <p className="gs-eyebrow mb-6">Ghatak Sports Academy India</p>
            <h1 className="font-display text-[clamp(3.7rem,8vw,7.5rem)] leading-[0.88] tracking-tight">
              TRAIN WITH
              <br />
              PURPOSE.
              <br />
              <span className="text-ember">
                RISE WITH
                <br className="hidden sm:block" /> DISCIPLINE.
              </span>
            </h1>
            <p className="mt-6 max-w-md text-sm leading-relaxed text-bone/65 sm:text-base">
              Martial arts training in Lucknow for stronger bodies, confident
              minds and a lifelong spirit of discipline. Find your path, from
              your first class to your next challenge.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/enroll" className="gs-btn">
                Start your journey <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/programs" className="gs-btn-ghost">
                Explore programs <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
            <p lang="hi" className="mt-8 text-sm text-bone/65">
              शक्ति, साहस और अनुशासन।{' '}
              <span className="ml-2 hidden text-xs sm:inline">
                Strength is born from discipline.
              </span>
            </p>
          </div>
          <div className="relative min-h-[340px] bg-ink-elevated sm:min-h-[420px] lg:min-h-full">
            <img
              src="/assets/hero/slider0.webp"
              alt="Martial artists training at Ghatak Sports Academy"
              ref={poster}
              {...{ fetchpriority: 'high' }}
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover"
            />
            {!failed && (
              <video
                ref={video}
                src="/assets/hero/intro.mp4"
                poster="/assets/hero/slider0.webp"
                muted={muted}
                loop
                playsInline
                preload="none"
                onPause={() => setPaused(true)}
                onError={() => setFailed(true)}
                onPlay={() => setPaused(false)}
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink-deep via-ink-deep/10 to-transparent" />
            <div className="absolute left-5 right-5 top-5 flex items-center justify-between gap-3">
              <span className="rounded-sm border border-bone/25 bg-ink-deep/70 px-3 py-2 text-[10px] font-semibold uppercase tracking-widest backdrop-blur-sm">
                Inside the academy
              </span>
              {!failed && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={togglePlayback}
                    aria-label={
                      paused ? 'Play academy video' : 'Pause academy video'
                    }
                    className="rounded-full border border-bone/25 bg-ink-deep/70 p-3 text-bone backdrop-blur-sm focus-visible:ring-2 focus-visible:ring-ember"
                  >
                    {paused ? (
                      <Play className="h-4 w-4" />
                    ) : (
                      <Pause className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMuted((v) => !v)}
                    aria-label={
                      muted ? 'Unmute academy video' : 'Mute academy video'
                    }
                    className="rounded-full border border-bone/25 bg-ink-deep/70 p-3 text-bone backdrop-blur-sm focus-visible:ring-2 focus-visible:ring-ember"
                  >
                    {muted ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
              )}
            </div>
            <div className="absolute bottom-6 left-6 right-6 sm:bottom-9 sm:left-9">
              <p className="mb-3 text-[10px] uppercase tracking-[0.22em] text-ember">
                More than a workout
              </p>
              <p className="max-w-sm font-display text-4xl leading-none sm:text-5xl">
                A PLACE TO FIND
                <br />
                YOUR FIGHTING SPIRIT.
              </p>
              <Link
                to="/about"
                className="mt-4 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-bone/75"
              >
                Meet the academy <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Link
            to="/programs"
            className="group flex items-center gap-4 rounded-lg border border-ink-line/50 bg-ink p-5"
          >
            <ProgramIcon
              slug="karate"
              className="h-10 w-10 shrink-0 text-ember"
            />
            <div>
              <p className="text-[10px] uppercase tracking-widest text-bone/65">
                Find your discipline
              </p>
              <p className="mt-1 font-display text-2xl">
                {programs.length} training programs
              </p>
            </div>
            <ArrowUpRight className="ml-auto h-5 w-5 text-bone/65 group-hover:text-ember" />
          </Link>
          <Link
            to="/program-finder"
            className="group flex items-center gap-4 rounded-lg border border-ember/40 bg-ember/5 p-5"
          >
            <Sparkles className="h-8 w-8 shrink-0 text-ember" />
            <div>
              <p className="text-[10px] uppercase tracking-widest text-bone/65">
                Not sure where to start?
              </p>
              <p className="mt-1 font-display text-2xl">Find your program</p>
            </div>
            <ArrowUpRight className="ml-auto h-5 w-5 text-ember" />
          </Link>
          <Link
            to="/facilities"
            className="group flex items-center gap-4 rounded-lg border border-ink-line/50 bg-ink p-5"
          >
            <MapPin className="h-8 w-8 shrink-0 text-ember" />
            <div>
              <p className="text-[10px] uppercase tracking-widest text-bone/65">
                Come see for yourself
              </p>
              <p className="mt-1 font-display text-2xl">
                Explore our facilities
              </p>
            </div>
            <ArrowUpRight className="ml-auto h-5 w-5 text-bone/65 group-hover:text-ember" />
          </Link>
        </div>
      </div>
    </section>
  );
}

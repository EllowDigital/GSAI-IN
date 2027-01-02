import { Navigate, Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Award, Newspaper } from 'lucide-react';
import Seo from '@/components/seo/Seo';
import { useStudentAuth } from './StudentAuthContext';
import {
  BeltLadder,
  LoopBackdrop,
  ProgressOrbit,
  TrainingPulse,
} from '@/components/student/StudentArt';

const FEATURES = [
  ['Academy updates', 'News, photos and announcements', Newspaper],
  ['Events and exams', 'Dates, registrations and certificates', CalendarDays],
  ['Your records', 'Training progress, fees and receipts', Award],
] as const;

const STEPS = ['Student ID', 'Email PIN', 'Your password'] as const;

export default function StudentLanding() {
  const { isAuthenticated } = useStudentAuth();

  // Redirect to dashboard if already logged in
  if (isAuthenticated) {
    return <Navigate to="/student/dashboard" replace />;
  }

  return (
    <main className="student-entry student-stage grid min-h-dvh place-items-center px-4 py-6 sm:py-10">
      <Seo noIndex title="Student Portal" />
      <div className="w-full max-w-5xl space-y-4">
        <section className="student-panel px-5 pb-14 pt-7 sm:px-10 sm:pb-20 sm:pt-12 lg:px-14">
          <LoopBackdrop />
          <ProgressOrbit className="absolute -right-10 -top-10 z-0 w-40 opacity-70 sm:right-6 sm:top-6 sm:w-56 lg:w-72" />
          <TrainingPulse className="absolute inset-x-0 bottom-3 z-0 h-10 w-full opacity-80" />
          <div className="flex items-center gap-3 text-sm font-semibold">
            <img
              src="/assets/images/logo.webp"
              alt=""
              width="48"
              height="48"
              className="size-12 rounded-xl bg-white p-1"
            />
            <span className="min-w-0">Ghatak Sports Academy India</span>
          </div>
          <p className="student-eyebrow mt-8 sm:mt-12">For enrolled students</p>
          <h1 className="student-display mt-3 text-[clamp(2.25rem,9vw,4.5rem)]">
            Student portal
          </h1>
          <p className="mt-4 max-w-lg text-[0.9375rem] leading-relaxed text-muted-foreground sm:text-base">
            Check academy notices, register for competitions and follow your
            progress from your first class to your next promotion.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              className="inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-primary px-6 font-semibold text-primary-foreground transition-transform hover:-translate-y-0.5"
              to="/student/login"
            >
              Student sign-in <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border bg-background/60 px-6 font-semibold transition-colors hover:border-primary/60"
              to="/enroll"
            >
              New admission
            </Link>
          </div>
        </section>

        <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
          {FEATURES.map(([title, detail, Icon]) => (
            <section key={title} className="student-tile bg-card sm:p-6">
              <span className="mb-3 grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h2 className="font-bold">{title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
            </section>
          ))}
        </div>

        <section className="student-panel flex flex-wrap items-center gap-x-8 gap-y-4 p-5 sm:p-6">
          <BeltLadder className="h-14 w-24 shrink-0" />
          <div className="min-w-0 flex-1 basis-60">
            <h2 className="font-bold">First sign-in takes three steps</h2>
            <ol className="mt-3 flex flex-wrap gap-2 text-sm">
              {STEPS.map((step, i) => (
                <li key={step} className="student-chip">
                  <span className="text-primary">{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </section>

        <div className="flex flex-wrap justify-between gap-3 px-1 pt-2 text-sm text-muted-foreground">
          <Link
            to="/"
            className="inline-flex min-h-10 items-center font-medium text-primary hover:underline"
          >
            Academy website
          </Link>
          <a
            href="https://ellowdigital.space"
            rel="noopener noreferrer"
            target="_blank"
            className="inline-flex min-h-10 items-center hover:text-foreground"
          >
            Powered by EllowDigital
          </a>
        </div>
      </div>
    </main>
  );
}

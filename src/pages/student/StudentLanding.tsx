import { Navigate, Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Award, Newspaper } from 'lucide-react';
import Seo from '@/components/seo/Seo';
import { useStudentAuth } from './StudentAuthContext';

const landingKeywords = [
  'ghatak sports student portal',
  'ghatak sports student login',
  'ghatak sports academy student portal',
  'gsai student portal',
  'student portal lucknow',
  'ghatak sports academy login',
  'sports academy student dashboard',
  'ghatak sports fees portal',
];

const landingStructuredData = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'Ghatak Sports Student Portal',
  url: 'https://ghataksportsacademy.com/student',
  description:
    'Official student portal landing page for Ghatak Sports Academy India. Access your student dashboard, view fees, and get academy updates.',
  publisher: {
    '@type': 'Organization',
    name: 'Ghatak Sports Academy India',
    logo: {
      '@type': 'ImageObject',
      url: 'https://ghataksportsacademy.com/logo.png', // Update with actual logo URL if available
    },
  },
  isPartOf: {
    '@type': 'WebSite',
    name: 'Ghatak Sports Academy India',
    url: 'https://ghataksportsacademy.com',
  },
};

export default function StudentLanding() {
  const { isAuthenticated } = useStudentAuth();

  // Redirect to dashboard if already logged in
  if (isAuthenticated) {
    return <Navigate to="/student/dashboard" replace />;
  }

  return (
    <main className="student-entry grid min-h-dvh place-items-center bg-slate-50 px-4 py-10">
      <Seo
        title="GSAI Student Portal — Login, Fees & Dashboard"
        description="Official Ghatak Sports Academy India student portal. Sign in to view fees, progress, certificates, announcements and upcoming events."
        canonical="/student"
        keywords={landingKeywords}
        structuredData={[landingStructuredData]}
      />
      <div className="w-full max-w-5xl overflow-hidden rounded-3xl border bg-white shadow-sm">
        <div className="bg-slate-900 px-6 py-10 text-white sm:p-14">
          <div className="flex items-center gap-3 text-sm font-semibold text-teal-200">
            <img
              src="/assets/images/logo.webp"
              alt=""
              className="size-12 rounded-lg bg-white p-1"
            />
            Ghatak Sports Academy India
          </div>
          <h1 className="mt-8 text-4xl font-bold tracking-tight sm:text-5xl">
            Student portal
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-slate-300">
            Check academy notices, register for competitions and follow your
            progress from your first class to your next promotion.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              className="inline-flex min-h-12 items-center gap-3 rounded-xl bg-teal-300 px-5 font-semibold text-slate-950 hover:bg-teal-200"
              to="/student/login"
            >
              Student sign-in <ArrowRight size={18} />
            </Link>
            <Link
              className="inline-flex min-h-12 items-center rounded-xl border border-white/30 px-5 font-semibold hover:bg-white/10"
              to="/enroll"
            >
              New admission
            </Link>
          </div>
        </div>
        <div className="grid gap-6 p-6 sm:grid-cols-3 sm:p-10">
          {(
            [
              ['Academy updates', 'News, photos and announcements', Newspaper],
              [
                'Events and exams',
                'Dates, registrations and certificates',
                CalendarDays,
              ],
              ['Your records', 'Training progress, fees and receipts', Award],
            ] as const
          ).map(([title, detail, Icon]) => (
            <section key={title}>
              <Icon className="mb-3 text-teal-700" />
              <h2 className="font-bold">{title}</h2>
              <p className="mt-1 text-sm text-slate-600">{detail}</p>
            </section>
          ))}
        </div>
        <div className="flex flex-wrap justify-between gap-3 border-t p-6 text-sm text-slate-600">
          <Link to="/" className="font-medium text-teal-700 hover:underline">
            Academy website
          </Link>
          <a
            href="https://ellowdigital.space"
            rel="noopener noreferrer"
            target="_blank"
          >
            Powered by EllowDigital
          </a>
        </div>
      </div>
    </main>
  );
}

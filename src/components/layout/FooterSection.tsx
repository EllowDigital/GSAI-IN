import { memo, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUp,
  ArrowUpRight,
  Instagram,
  Twitter,
  Youtube,
  Heart,
} from 'lucide-react';
import { programs } from '@/constants/programsData';
import { academyLinks, navLinks } from '@/constants/navLinks';
import { InstallApp } from '@/components/common/InstallApp';
import { ACADEMY_CONTACT_EMAIL } from '@/config/contact';

const groups = [
  { title: 'Explore', links: navLinks },
  {
    title: 'Training',
    links: programs
      .map(({ slug, title }) => ({ name: title, href: '/programs/' + slug }))
      .concat({ name: 'Program finder', href: '/program-finder' }),
  },
  {
    title: 'Academy',
    links: [
      ...academyLinks,
      { name: 'Press', href: '/press' },
      { name: 'Citations', href: '/citations' },
      { name: 'Student Portal', href: '/student' },
      { name: 'Admissions', href: '/enroll' },
    ],
  },
];
const socials = [
  {
    label: 'YouTube',
    href: 'https://www.youtube.com/@ghatakgsai',
    Icon: Youtube,
  },
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/ghataksportsacademy',
    Icon: Instagram,
  },
  {
    label: 'X (Twitter)',
    href: 'https://x.com/ghataksportsacademy',
    Icon: Twitter,
  },
];

function UpdatedDate() {
  const target = useRef<HTMLSpanElement>(null);
  const [date, setDate] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const response = await fetch('/last-updated.json', {
          signal: controller.signal,
        });
        if (!response.ok) return;
        const { lastUpdated } = await response.json();
        if (lastUpdated)
          setDate(
            new Intl.DateTimeFormat('en-GB', {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            }).format(new Date(lastUpdated))
          );
      } catch {
        /* The optional timestamp should not affect navigation. */
      }
    };
    if (!target.current || typeof IntersectionObserver === 'undefined') {
      void load();
      return () => controller.abort();
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          void load();
        }
      },
      { rootMargin: '400px' }
    );
    observer.observe(target.current);
    return () => {
      controller.abort();
      observer.disconnect();
    };
  }, []);
  return (
    <span ref={target} className="min-h-4">
      {date && 'Last updated ' + date}
    </span>
  );
}

function FooterSection({ showCta = true }: { showCta?: boolean }) {
  return (
    <footer className="border-t border-bone/10 bg-ink-deep">
      <div className="public-page-container">
        {showCta && (
          <div className="flex flex-wrap items-center justify-between gap-6 border-b border-bone/10 py-10 sm:py-14">
            <div>
              <h2 className="gs-display text-3xl sm:text-4xl">
                Ready to start?
              </h2>
              <p className="mt-2 text-bone/70">
                Join our academy and begin your martial arts journey today.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a className="gs-btn-ghost" href="tel:+916394135988">
                Call now
              </a>
              <Link className="gs-btn" to="/contact">
                Contact us <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 py-10 text-sm text-bone/70 md:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1fr] lg:gap-12">
          <div className="col-span-full max-w-md lg:col-span-1">
            <Link
              to="/"
              className="inline-flex items-center gap-3 text-lg font-semibold tracking-tight text-bone"
            >
              <img
                src="/assets/images/crest.webp"
                loading="lazy"
                alt=""
                width="48"
                height="48"
              />
              Ghatak Sports Academy India™
            </Link>
            <p className="my-5 leading-relaxed">
              Empowering youth and athletes through structured training,
              discipline, and innovation. Join our thriving community to unlock
              your strength and potential.
            </p>
            <address className="not-italic leading-relaxed">
              <Link className="block hover:text-ember" to="/locations/lucknow">
                Badshah kheda, Takrohi Rd, nearby Balaji Chauraha, Indira Nagar,
                Lucknow, Uttar Pradesh 226028
              </Link>
              <p className="mt-3">
                Mon–Sat · 4:00 PM – 8:00 PM
                <br />
                Sun · 7:00 AM – 11:00 AM
              </p>
              <a
                className="mt-3 flex min-h-10 items-center text-bone hover:text-ember"
                href="tel:+916394135988"
              >
                +91 63941 35988
              </a>
              <a
                className="inline-flex min-h-10 items-center text-bone hover:text-ember"
                href={'mailto:' + ACADEMY_CONTACT_EMAIL}
              >
                {ACADEMY_CONTACT_EMAIL}
              </a>
            </address>
            <div className="mt-3 flex gap-2">
              {socials.map(({ label, href, Icon }) => (
                <a
                  key={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  href={href}
                  className="grid size-11 place-items-center rounded-full border border-bone/15 hover:border-ember hover:text-ember"
                >
                  <Icon aria-hidden className="size-5" />
                </a>
              ))}
            </div>
            <InstallApp />
          </div>
          {groups.map(({ title, links }) => (
            <div key={title} className="last:max-md:col-span-full">
              <h3 className="mb-3 text-base font-semibold text-bone">
                {title}
              </h3>
              <ul
                className={
                  title === 'Academy' ? 'grid grid-cols-2 gap-x-5 md:block' : ''
                }
              >
                {links.map(({ name, href }) => (
                  <li key={href}>
                    <Link
                      to={href}
                      className="inline-flex min-h-11 items-center transition-colors hover:text-ember"
                    >
                      {name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-bone/10 py-6 text-xs text-bone/70">
          <p className="mr-auto">
            © {new Date().getFullYear()} Ghatak Sports Academy India™. All
            rights reserved.
          </p>
          <Link to="/privacy" className="py-3 hover:text-ember">
            Privacy Policy
          </Link>
          <Link to="/terms" className="py-3 hover:text-ember">
            Terms of Service
          </Link>
          <button
            type="button"
            aria-label="Back to top"
            className="grid size-11 place-items-center rounded-full bg-ink-elevated hover:text-ember"
            onClick={() => {
              document
                .getElementById('public-content')
                ?.focus({ preventScroll: true });
              window.scrollTo({
                top: 0,
                behavior: window.matchMedia('(prefers-reduced-motion: reduce)')
                  .matches
                  ? 'instant'
                  : 'smooth',
              });
            }}
          >
            <ArrowUp aria-hidden className="size-4" />
          </button>
        </div>
        <div className="flex flex-wrap justify-between gap-3 pb-8 text-xs text-bone/65">
          <UpdatedDate />
          <span className="inline-flex items-center gap-1.5">
            Crafted with{' '}
            <Heart className="size-3 fill-ember text-ember" aria-label="love" />{' '}
            by{' '}
            <a
              href="https://ellowdigital.space"
              target="_blank"
              rel="noopener noreferrer"
              className="text-ember hover:underline"
            >
              EllowDigital
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
export default memo(FooterSection);

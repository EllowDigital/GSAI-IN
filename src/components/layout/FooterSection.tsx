import '@/styles/footer.css';
import { ADDRESS } from '@/seo/identity';
import { memo, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUp,
  ArrowUpRight,
  Instagram,
  Twitter,
  Youtube,
  Heart,
  MapPin,
  Phone,
  Mail,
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
    <footer className="academy-footer">
      <div className="public-page-container">
        {showCta && (
          <div className="footer-invitation">
            <div className="footer-invitation-copy">
              <span className="gs-eyebrow">Your next chapter</span>
              <h2 className="gs-display footer-invitation-title">
                Ready to start?
              </h2>
              <p className="footer-invitation-description">
                Join our academy and begin your martial arts journey today.
              </p>
            </div>
            <div className="footer-invitation-actions">
              <a className="gs-btn-ghost" href="tel:+916394135988">
                Call now
              </a>
              <Link className="gs-btn" to="/contact">
                Contact us <ArrowUpRight className="size-4" aria-hidden />
              </Link>
            </div>
          </div>
        )}
        <div className="footer-directory">
          <div className="footer-identity">
            <Link to="/" className="footer-brand">
              <img
                src="/assets/images/crest.webp"
                loading="lazy"
                alt=""
                width="48"
                height="48"
              />
              <span>
                Ghatak Sports Academy
                <span className="footer-brand-location">India · Lucknow</span>
              </span>
            </Link>
            <p className="footer-brand-description">
              Martial arts, combat sports and fitness coaching for children,
              teenagers and adults in Lucknow.
            </p>
            <address className="footer-contact">
              <Link className="footer-contact-link" to="/locations/lucknow">
                <MapPin aria-hidden className="size-4" />
                <span>{ADDRESS}</span>
              </Link>
              <p className="footer-directions">
                <Link to="/contact" className="footer-text-link">
                  Check batch timings and directions
                </Link>
              </p>
              <a className="footer-contact-link" href="tel:+916394135988">
                <Phone aria-hidden className="size-4" />
                <span>+91 63941 35988</span>
              </a>
              <a
                className="footer-contact-link"
                href={'mailto:' + ACADEMY_CONTACT_EMAIL}
              >
                <Mail aria-hidden className="size-4" />
                <span>{ACADEMY_CONTACT_EMAIL}</span>
              </a>
            </address>
            <div className="footer-socials">
              {socials.map(({ label, href, Icon }) => (
                <a
                  key={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  href={href}
                  className="footer-icon-link"
                >
                  <Icon aria-hidden className="size-5" />
                </a>
              ))}
            </div>
            <InstallApp />
          </div>
          {groups.map(({ title, links }) => (
            <nav
              key={title}
              className="footer-link-group"
              aria-label={title + ' footer links'}
            >
              <h2 className="footer-group-title">{title}</h2>
              <ul>
                {links.map(({ name, href }) => (
                  <li key={href}>
                    <Link to={href} className="footer-nav-link">
                      {name}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="footer-bottom">
          <p className="footer-copyright">
            © {new Date().getFullYear()} Ghatak Sports Academy India. All rights
            reserved.
          </p>
          <Link to="/privacy" className="footer-legal-link">
            Privacy Policy
          </Link>
          <Link to="/terms" className="footer-legal-link">
            Terms of Service
          </Link>
          <button
            type="button"
            aria-label="Back to top"
            className="footer-icon-link footer-top"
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
        <div className="footer-credits">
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

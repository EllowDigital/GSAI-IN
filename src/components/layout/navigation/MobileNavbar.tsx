import React from 'react';
import {
  Menu,
  X,
  Home,
  Info,
  Trophy,
  Image,
  Newspaper,
  HelpCircle,
  Phone,
  GraduationCap,
  CalendarDays,
  ArrowUpRight,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { useNavbar } from '@/hooks/useNavbar';
import { NavLinkItem } from './NavLinkItem';
import { academyLinks, navLinks } from '@/constants/navLinks';
import { ACADEMY_CONTACT_EMAIL } from '@/config/contact';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Home,
  About: Info,
  Programs: Trophy,
  Competitions: Trophy,
  Gallery: Image,
  Events: CalendarDays,
  Blog: Newspaper,
  News: Newspaper,
  FAQ: HelpCircle,
  Contact: Phone,
};

export function MobileNavbar() {
  const { panel, mounted, mobileOpen, openMenu, closeMenu } = useNavbar();
  return (
    <>
      <div className="xl:hidden w-full font-body text-bone">
        <div className="academy-mobile-bar flex h-[var(--nav-height)] items-center justify-between">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-1.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember"
            aria-label="Ghatak Sports Academy India home"
            onClick={closeMenu}
          >
            <img
              src="/assets/images/crest.webp"
              alt=""
              width={36}
              height={36}
              className="size-10 max-[360px]:size-8 max-[320px]:hidden shrink-0 object-contain"
              loading="eager"
              decoding="async"
            />
            <span className="font-display text-[14px] min-[380px]:text-[16px] leading-[1.08] tracking-tight max-[330px]:text-[12px]">
              Ghatak Sports{' '}
              <span className="block text-ember">Academy India</span>
            </span>
          </Link>
          <div className="academy-mobile-actions flex shrink-0 items-center gap-2">
            <Link
              to="/enroll"
              className="flex min-h-11 items-center gap-1 rounded-xl bg-ember px-3 max-[360px]:px-2 text-xs font-semibold text-ember-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
              aria-label="Enroll at Ghatak Sports Academy India"
            >
              Enroll{' '}
              <ArrowUpRight
                className="h-3.5 w-3.5 max-[360px]:hidden"
                aria-hidden="true"
              />
            </Link>

            <button
              type="button"
              className="academy-menu-trigger flex h-11 w-11 items-center justify-center rounded-xl border border-bone/20 bg-ink-elevated text-bone transition-colors hover:border-ember focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember"
              aria-label="Open mobile menu"
              aria-haspopup="dialog"
              aria-expanded={mobileOpen}
              onClick={openMenu}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
              <span className="academy-menu-label" aria-hidden="true">
                Menu
              </span>
            </button>
          </div>
        </div>
      </div>

      {mounted &&
        createPortal(
          <dialog
            ref={panel}
            data-surface="navigation"
            aria-labelledby="mobile-nav-title"
            aria-describedby="mobile-nav-description"
            onClose={closeMenu}
            onClick={(e) => {
              if (e.target !== e.currentTarget) return;
              const { top, bottom, left, right } =
                e.currentTarget.getBoundingClientRect();
              if (
                e.clientX < left ||
                e.clientX > right ||
                e.clientY < top ||
                e.clientY > bottom
              )
                closeMenu();
            }}
            className="fixed max-w-none flex-col overflow-y-auto overscroll-contain p-0 font-body text-bone"
          >
            <header className="shrink-0 border-b border-ink-line px-5 pb-5 pt-5 pr-20">
              <button
                type="button"
                onClick={closeMenu}
                aria-label="Close navigation"
                className="absolute right-4 top-5 grid size-11 place-items-center rounded-xl border border-bone/15"
              >
                <X className="size-5" aria-hidden />
              </button>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-ember">
                Ghatak Sports Academy India
              </p>
              <h2
                id="mobile-nav-title"
                className="text-3xl font-semibold tracking-tight"
              >
                Explore the academy
              </h2>
              <p
                id="mobile-nav-description"
                className="mt-1 text-xs text-bone/60"
              >
                Programs, admissions and student resources
              </p>
            </header>

            <div className="shrink-0 grow px-4 py-4">
              <Link
                to="/program-finder"
                onClick={closeMenu}
                className="mb-5 flex min-h-[72px] items-center gap-3 rounded-xl border border-ember/30 bg-ember/10 px-4 py-3 transition-colors hover:bg-ember/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember"
              >
                <Sparkles
                  className="h-5 w-5 shrink-0 text-ember"
                  aria-hidden="true"
                />
                <span className="flex-1">
                  <span className="block text-sm font-semibold">
                    Find your program
                  </span>
                  <span className="mt-0.5 block text-xs text-bone/60">
                    Personalised guidance with AI
                  </span>
                </span>
                <ArrowUpRight
                  className="h-4 w-4 text-ember"
                  aria-hidden="true"
                />
              </Link>
              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-bone/70">
                Quick links
              </p>
              <nav
                aria-label="Mobile navigation"
                className="grid grid-cols-2 gap-2 max-[359px]:grid-cols-1"
              >
                {navLinks.map((link) => {
                  const Icon = iconMap[link.name] || Home;
                  return (
                    <NavLinkItem
                      key={link.name}
                      name={link.name}
                      href={link.href}
                      onClick={closeMenu}
                      className="group flex min-h-12 items-center gap-2 rounded-xl border border-bone/10 bg-bone/5 px-2.5 py-3 transition-colors hover:border-ember/50 hover:bg-ink-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember"
                    >
                      <Icon
                        className="h-[18px] w-[18px] shrink-0 text-ember"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 text-[13px] sm:text-sm font-medium">
                        {link.name}
                      </span>
                    </NavLinkItem>
                  );
                })}
              </nav>
              <p className="mb-2 mt-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-bone/60">
                Academy
              </p>
              <div className="grid gap-1">
                {academyLinks.map(({ name, href }) => (
                  <NavLinkItem
                    key={href}
                    href={href}
                    name={name}
                    onClick={closeMenu}
                    className="flex min-h-11 items-center justify-between rounded-xl hover:bg-bone/5 px-3 text-sm text-bone hover:border-ember focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember"
                  >
                    {name}{' '}
                    <ArrowUpRight className="size-4 text-ember" aria-hidden />
                  </NavLinkItem>
                ))}
              </div>
              <div className="mt-5 flex flex-col gap-2 border-t border-ink-line pt-4">
                <a
                  href="tel:+916394135988"
                  className="flex min-h-11 items-center gap-2 text-sm text-bone/70 hover:text-bone"
                >
                  <Phone className="h-4 w-4 text-ember" aria-hidden="true" />{' '}
                  +91 63941 35988
                </a>
                <a
                  href={`mailto:${ACADEMY_CONTACT_EMAIL}`}
                  className="flex min-h-11 items-center break-all text-xs text-bone/60 hover:text-bone"
                >
                  {ACADEMY_CONTACT_EMAIL}
                </a>
              </div>
            </div>

            <footer className="shrink-0 space-y-2 border-t border-ink-line bg-bone/5 px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
              <Link
                to="/enroll"
                onClick={closeMenu}
                className="flex min-h-12 items-center justify-between rounded-xl bg-ember px-4 text-sm font-semibold text-ember-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
              >
                Start your journey{' '}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                to="/student"
                onClick={closeMenu}
                className="flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm text-bone/70 hover:bg-ink-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember"
              >
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                Student Portal
              </Link>
            </footer>
          </dialog>,
          document.body
        )}
    </>
  );
}

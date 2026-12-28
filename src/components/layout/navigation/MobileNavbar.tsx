import React from 'react';
import {
  Menu,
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
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { NavLinkItem } from './NavLinkItem';
import { academyLinks, navLinks } from '@/constants/navLinks';
import { ACADEMY_CONTACT_EMAIL } from '@/config/contact';

interface MobileNavbarProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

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

export function MobileNavbar({ mobileOpen, setMobileOpen }: MobileNavbarProps) {
  const closeMenu = () => setMobileOpen(false);

  return (
    <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
      <div className="xl:hidden w-full font-body text-bone">
        <div className="flex min-h-16 items-center justify-between gap-2 px-3 sm:px-5 py-2">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember"
            aria-label="Go to homepage"
            onClick={closeMenu}
          >
            <img
              src="/icons/android-chrome-192x192.png"
              alt="Ghatak Sports Academy India Logo"
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 object-contain"
              loading="eager"
              decoding="async"
            />
            <span className="flex min-w-0 flex-col">
              <span className="font-display text-2xl leading-none tracking-wide">
                GSAI<span className="text-ember">.</span>
              </span>
              <span className="mt-1 text-[9px] sm:text-[10px] uppercase tracking-[0.12em] text-bone/60">
                Ghatak Sports Academy
              </span>
            </span>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/enroll"
              className="flex min-h-11 items-center gap-1 rounded-full bg-ember px-3 text-xs font-semibold text-ember-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
              aria-label="Enroll at Ghatak Sports Academy"
            >
              Enroll <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <DialogTrigger asChild>
              <button
                type="button"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-bone/20 bg-ink-elevated text-bone transition-colors hover:border-ember focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember"
                aria-label="Open mobile menu"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
            </DialogTrigger>
          </div>
        </div>
      </div>

      <DialogContent
        data-surface="navigation"
        className="left-auto right-0 top-0 flex h-dvh max-h-dvh w-full max-w-md translate-x-0 translate-y-0 flex-col gap-0 overflow-y-auto overscroll-contain rounded-none border-0 border-l border-ink-line bg-ink p-0 font-body text-bone sm:rounded-none data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right data-[state=open]:zoom-in-100 data-[state=closed]:zoom-out-100 motion-reduce:animate-none [&>button]:right-5 [&>button]:top-6 [&>button]:flex [&>button]:h-11 [&>button]:w-11 [&>button]:items-center [&>button]:justify-center [&>button]:rounded-full [&>button]:border [&>button]:border-ink-line [&>button]:bg-ink-elevated [&>button]:opacity-100 [&>button]:focus:ring-ember [&>button>svg]:h-5 [&>button>svg]:w-5"
      >
        <header className="shrink-0 border-b border-ink-line px-5 pb-5 pt-[max(1.5rem,env(safe-area-inset-top))] pr-20">
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-ember">
            Ghatak Sports Academy India
          </p>
          <DialogTitle className="font-display text-4xl font-normal uppercase tracking-wide">
            Explore GSAI
          </DialogTitle>
          <DialogDescription className="mt-1 text-xs text-bone/60">
            Explore the academy. Find your discipline.
          </DialogDescription>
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
            <ArrowUpRight className="h-4 w-4 text-ember" aria-hidden="true" />
          </Link>
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-bone/50">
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
                  className="group flex min-h-12 items-center gap-2 rounded-xl border border-ink-line bg-ink-elevated/60 px-3 py-3 transition-colors hover:border-ember/50 hover:bg-ink-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember"
                >
                  <Icon
                    className="h-[18px] w-[18px] shrink-0 text-ember"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 text-[13px] font-medium">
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
                className="flex min-h-11 items-center justify-between rounded-lg border border-ink-line px-3 text-sm text-bone hover:border-ember focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember"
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
              <Phone className="h-4 w-4 text-ember" aria-hidden="true" /> +91
              63941 35988
            </a>
            <a
              href={`mailto:${ACADEMY_CONTACT_EMAIL}`}
              className="flex min-h-11 items-center break-all text-xs text-bone/60 hover:text-bone"
            >
              {ACADEMY_CONTACT_EMAIL}
            </a>
          </div>
        </div>

        <footer className="shrink-0 space-y-2 border-t border-ink-line bg-ink px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Link
            to="/enroll"
            onClick={closeMenu}
            className="flex min-h-12 items-center justify-between rounded-lg bg-ember px-4 text-sm font-semibold text-ember-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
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
      </DialogContent>
    </Dialog>
  );
}

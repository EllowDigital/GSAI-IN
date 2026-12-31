import { ChevronDown, GraduationCap, ArrowUpRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { NavLinkItem } from './NavLinkItem';
import { navLinks, academyLinks } from '@/constants/navLinks';

const itemClass =
  'nav-link inline-flex min-h-11 items-center justify-center rounded-full px-2 text-[13px] min-[1380px]:px-2.5 min-[1380px]:text-sm font-medium text-bone/80 transition-colors hover:bg-bone/5 hover:text-bone focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember';

export function DesktopNavbar() {
  const { pathname } = useLocation();
  const inMore =
    academyLinks.some((link) => link.href === pathname) ||
    pathname === '/program-finder';
  return (
    <div className="hidden xl:flex h-[var(--nav-height)] w-full items-center justify-between gap-2 font-body text-bone">
      <Link
        to="/"
        className="flex shrink-0 items-center gap-2 rounded-lg px-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember"
        aria-label="Ghatak Sports Academy India home"
      >
        <img
          src="/assets/images/crest.webp"
          alt=""
          width={44}
          height={44}
          className="size-11"
        />
        <span className="font-display text-[14px] min-[380px]:text-[16px] leading-[1.08] tracking-tight max-[330px]:text-[12px]">
          Ghatak Sports <span className="block text-ember">Academy India</span>
        </span>
      </Link>
      <div className="flex items-center gap-px">
        {navLinks.map(({ name, href }) => (
          <NavLinkItem
            key={href}
            name={name}
            href={href}
            className={itemClass}
          />
        ))}
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger
            data-current={inMore || undefined}
            className={itemClass + (inMore ? ' text-ember' : '')}
          >
            More <ChevronDown className="ml-1 size-4" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            sideOffset={20}
            collisionPadding={18}
            className="academy-popover z-[80] w-64 max-h-[var(--radix-dropdown-menu-content-available-height)] overflow-y-auto rounded-3xl border-ink-line bg-ink p-2 text-bone"
          >
            {[
              { name: 'Find your program', href: '/program-finder' },
              ...academyLinks,
            ].map(({ name, href }) => (
              <DropdownMenuItem
                key={href}
                asChild
                className="min-h-11 justify-between rounded-2xl px-3 cursor-pointer focus:bg-ink-elevated focus:text-ember"
              >
                <Link
                  to={href}
                  aria-current={pathname === href ? 'page' : undefined}
                >
                  {name}{' '}
                  <ArrowUpRight className="size-4 opacity-60" aria-hidden />
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Link
          to="/student"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-bone/20 px-3 text-sm font-medium transition-colors hover:border-ember focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ember"
        >
          <GraduationCap className="size-4" aria-hidden /> Student Portal
        </Link>
        <Link
          to="/enroll"
          aria-label="Enroll at Ghatak Sports Academy India"
          className="inline-flex min-h-11 items-center gap-1 rounded-full bg-ember px-4 text-sm font-semibold text-ember-foreground transition-colors hover:bg-ember-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bone"
        >
          Enroll <ArrowUpRight className="size-4" aria-hidden />
        </Link>
      </div>
    </div>
  );
}

import { NavLink, Link } from 'react-router-dom';
import { ExternalLink, LogOut } from 'lucide-react';
import { allowedNavigation, adminPages } from '@/pages/admin/navigation';
import { useAdminAuth } from '@/pages/admin/AdminAuthProvider';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from '@/components/ui/tooltip';

interface SidebarProps {
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function AppSidebar({ collapsed = false, onNavigate }: SidebarProps) {
  const { signOut, userEmail, isAdmin, can } = useAdminAuth();
  const { groups, home } = allowedNavigation(isAdmin, can);
  return (
    <nav
      aria-label="Admin navigation"
      className="admin-navigation flex h-full min-h-0 flex-col text-slate-300"
    >
      <Link
        to={home}
        aria-label="GSAI dashboard"
        onClick={onNavigate}
        className={cn(
          'flex h-16 shrink-0 items-center gap-3 border-b border-white/10',
          collapsed ? 'justify-center' : 'px-5'
        )}
      >
        <img
          className="h-10 w-10 rounded-full bg-white object-contain"
          src="/assets/images/logo.webp"
          alt=""
        />
        {!collapsed && (
          <span className="text-lg font-bold tracking-tight text-white">
            GSAI{' '}
            <span className="font-medium text-slate-300">
              {isAdmin ? 'Admin' : 'CMS'}
            </span>
          </span>
        )}
      </Link>
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-3 py-4">
        {groups.map(({ group, items }) => (
          <div key={group}>
            {group !== 'Overview' &&
              (collapsed ? (
                <hr className="mx-2 mb-3 border-white/15" />
              ) : (
                <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  {group}
                </p>
              ))}
            <ul className="space-y-0.5">
              {items.map(({ title, url, icon: Icon, preload }) => {
                const link = (
                  <NavLink
                    end
                    to={url}
                    aria-label={title}
                    onClick={onNavigate}
                    onPointerEnter={preload}
                    onFocus={preload}
                    className={({ isActive }) =>
                      cn(
                        'admin-nav-link flex min-h-11 items-center gap-3 rounded-lg text-sm font-medium transition-colors lg:min-h-10',
                        collapsed ? 'justify-center' : 'px-3',
                        isActive
                          ? 'bg-primary text-white'
                          : 'hover:bg-white/10 hover:text-white'
                      )
                    }
                  >
                    <Icon
                      aria-hidden
                      className="h-[18px] w-[18px] shrink-0"
                      strokeWidth={1.8}
                    />
                    {!collapsed && title}
                  </NavLink>
                );
                return (
                  <li key={url}>
                    {collapsed ? (
                      <Tooltip delayDuration={150}>
                        <TooltipTrigger asChild>{link}</TooltipTrigger>
                        <TooltipContent side="right">{title}</TooltipContent>
                      </Tooltip>
                    ) : (
                      link
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <div className="shrink-0 border-t border-white/10 p-3">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          aria-label="View website"
          title="View website"
          className={cn(
            'flex h-10 items-center gap-3 rounded-lg text-sm hover:bg-white/10 hover:text-white',
            collapsed ? 'justify-center' : 'px-3'
          )}
        >
          <ExternalLink className="h-[18px] w-[18px]" />
          {!collapsed && 'View website'}
        </a>
        <div className="mt-1 flex items-center gap-2">
          {!collapsed && (
            <>
              <div className="ml-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-100 text-sm font-bold uppercase text-blue-900">
                {userEmail?.[0] || 'A'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white">
                  {isAdmin ? 'Administrator' : 'Student editor'}
                </p>
                <p
                  className="truncate text-xs text-slate-400"
                  title={userEmail?.replace(/@student\.gsai\.app$/, '')}
                >
                  {userEmail}
                </p>
              </div>
            </>
          )}
          <button
            onClick={() => void signOut()}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-lg hover:bg-white/10 hover:text-white"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </nav>
  );
}

const mobileLinks = adminPages.filter(({ segment }) =>
  ['', 'students', 'fees', 'enrollments'].includes(segment)
);

export function MobileAdminNav() {
  const { isAdmin, can } = useAdminAuth();
  const links = isAdmin ? mobileLinks : allowedNavigation(isAdmin, can).pages;
  if (links.length < 2) return null;
  return (
    <nav
      aria-label="Quick navigation"
      className="admin-mobile-nav grid shrink-0 auto-cols-fr grid-flow-col border-t bg-white sm:hidden"
    >
      {links.map(({ url, title, icon: Icon }) => (
        <NavLink
          key={url}
          to={url}
          end
          className={({ isActive }) =>
            cn(
              'flex min-h-14 flex-col items-center justify-center gap-1 font-medium',
              isActive ? 'text-primary' : 'text-muted-foreground'
            )
          }
        >
          <Icon className="h-5 w-5" aria-hidden />
          <span className="text-[clamp(0.625rem,2.8vw,0.75rem)]">
            {title === 'Dashboard'
              ? 'Home'
              : title === 'Testimonials'
                ? 'Reviews'
                : title}
          </span>
        </NavLink>
      ))}
    </nav>
  );
}

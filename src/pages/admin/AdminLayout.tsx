import {
  publishingGuide,
  publishingRule,
} from '../../../supabase/functions/_shared/academyRules';
import { useDeviceNotifications } from '@/components/common/DevicePreferences';
import { QueryActivity } from '@/components/common/QueryActivity';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import {
  QueryClient,
  QueryClientProvider,
  useQueryClient,
} from '@tanstack/react-query';
import {
  ChevronRight,
  Menu,
  PanelLeftClose,
  PanelLeft,
  Search,
  Plus,
} from 'lucide-react';
import { useAdminAuth } from './AdminAuthProvider';
import { allowedNavigation } from './navigation';
import AdminLoading from '@/components/admin/AdminLoading';
import { AppSidebar, MobileAdminNav } from '@/components/admin/AppSidebar';
import AdminCommandPalette from '@/components/admin/AdminCommandPalette';
import AdminNotificationBell from '@/components/admin/AdminNotificationBell';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useToast } from '@/hooks/useToast';
import { useRealtime } from '@/hooks/useRealtime';
import { usePersistentState } from '@/hooks/usePersistentState';
import { cn } from '@/lib/utils';

function AdminWorkspace() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarMode, setSidebarMode] = usePersistentState(
    'admin:sidebar-collapsed',
    '0',
    ['0', '1'] as const
  );
  const collapsed = sidebarMode === '1';
  const [commandOpen, setCommandOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const { isAdmin, can, client } = useAdminAuth();
  const { pages, create } = allowedNavigation(isAdmin, can);
  const current = pages.find(
    (item) => item.url === pathname.replace(/\/$/, '')
  );
  const pageTitle = current?.title ?? 'Page not found';
  useRealtime(isAdmin, can, client);
  useDeviceNotifications('admin', isAdmin);

  useEffect(() => {
    document.title = pageTitle + (isAdmin ? ' | GSAI Admin' : ' | GSAI CMS');
    main.current?.scrollTo(0, 0);
    if (main.current?.contains(document.activeElement))
      main.current.focus({ preventScroll: true });
  }, [pathname, pageTitle, isAdmin]);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const closeDrawer = () => setSidebarOpen(false);
    const onHistoryChange = () => {
      closeDrawer();
      setCommandOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        !(event.metaKey || event.ctrlKey) ||
        event.repeat ||
        event.defaultPrevented
      )
        return;
      const key = event.key.toLowerCase();
      if (key === 'k') {
        if (
          document.querySelector(
            '[role="dialog"]:not(:has([cmdk-root])), [role="alertdialog"]'
          )
        )
          return;
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if (
        key === 'b' &&
        !(event.target as Element)?.closest(
          'input,textarea,[contenteditable],[role="dialog"]'
        )
      ) {
        event.preventDefault();
        if (desktop.matches)
          setSidebarMode((prev) => (prev === '1' ? '0' : '1'));
        else setSidebarOpen((prev) => !prev);
      }
    };
    desktop.addEventListener('change', closeDrawer);
    window.addEventListener('popstate', onHistoryChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      desktop.removeEventListener('change', closeDrawer);
      window.removeEventListener('popstate', onHistoryChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [setSidebarMode]);

  const refreshing = useRef(false);
  const handleRefresh = async () => {
    if (refreshing.current) return;
    if (!navigator.onLine) {
      toast({ title: 'Reconnect to refresh this page', variant: 'warning' });
      return;
    }
    refreshing.current = true;
    try {
      await queryClient.invalidateQueries(
        {
          refetchType: 'active',
          predicate: (q) => q.queryKey[0] !== 'device-notifications',
        },
        { throwOnError: true }
      );
      toast({ title: 'Data refreshed' });
    } catch {
      toast({
        title: 'Could not refresh data',
        description: 'Check your connection and try again.',
        variant: 'error',
      });
    } finally {
      refreshing.current = false;
    }
  };

  return (
    <div className="admin-shell flex h-dvh w-full overflow-hidden text-foreground selection:bg-blue-100">
      <a
        href="#admin-main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-white"
      >
        Skip to content
      </a>
      <AdminCommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        onRefresh={handleRefresh}
      />
      <div
        className={cn(
          'hidden shrink-0 lg:block',
          collapsed ? 'w-[68px]' : 'w-[224px] xl:w-[240px]'
        )}
      >
        <AppSidebar collapsed={collapsed} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="admin-topbar relative flex shrink-0 items-center justify-between gap-2 border-b bg-white">
          <div className="flex min-w-0 items-center gap-1 sm:gap-3">
            <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
              <SheetTrigger
                className="admin-icon-button inline-flex lg:hidden"
                aria-label="Open navigation"
              >
                <Menu />
              </SheetTrigger>
              <SheetContent
                side="left"
                aria-describedby={undefined}
                className="admin-drawer w-[min(90vw,20rem)] border-none p-0 text-white"
              >
                <SheetTitle className="sr-only">Admin menu</SheetTitle>
                <AppSidebar onNavigate={() => setSidebarOpen(false)} />
              </SheetContent>
            </Sheet>
            <button
              className="admin-icon-button hidden lg:inline-flex"
              onClick={() => setSidebarMode(collapsed ? '0' : '1')}
              aria-label={
                collapsed ? 'Expand navigation' : 'Collapse navigation'
              }
              title="Toggle navigation (Ctrl+B)"
            >
              {collapsed ? <PanelLeft /> : <PanelLeftClose />}
            </button>
            <div className="hidden h-5 w-px bg-border lg:block" />
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden items-center gap-2 text-muted-foreground md:flex">
                {current?.group || 'Admin'}{' '}
                <ChevronRight className="h-3.5 w-3.5" />
              </span>
              {!isAdmin && (
                <span className="rounded-md bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-800">
                  CMS
                </span>
              )}
              <span className="truncate font-semibold">{pageTitle}</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center sm:gap-2">
            <button
              onClick={() => setCommandOpen(true)}
              aria-label="Search pages and actions"
              className="inline-flex h-11 w-11 items-center justify-center gap-2 rounded-lg text-sm text-muted-foreground hover:bg-muted hover:text-foreground sm:h-10 sm:w-auto sm:border sm:bg-slate-50 sm:px-3"
            >
              <Search className="h-[18px] w-[18px] sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">
                Search
                <span className="hidden xl:inline"> pages and actions</span>
              </span>
              <kbd className="ml-3 hidden rounded border bg-white px-1.5 py-0.5 font-sans text-[11px] sm:inline">
                {/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}
              </kbd>
            </button>
            {create.length > 0 && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label="Create new"
                  title="Create new"
                  className="admin-icon-button inline-flex"
                >
                  <Plus />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  collisionPadding={10}
                  className="max-h-[var(--radix-dropdown-menu-content-available-height)] w-56 overflow-y-auto rounded-xl p-1.5"
                >
                  <DropdownMenuLabel>Create new</DropdownMenuLabel>
                  {create.map(({ title, url, icon: Icon }) => (
                    <DropdownMenuItem key={url} asChild>
                      <Link to={url} className="min-h-11 cursor-pointer gap-3">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        {title}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            {isAdmin && <AdminNotificationBell />}
          </div>
          <QueryActivity />
        </header>
        <main
          id="admin-main-content"
          tabIndex={-1}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain focus-visible:ring-0"
          ref={main}
        >
          {!isAdmin && (
            <details className="mx-4 mt-4 rounded-lg border bg-card p-4 text-sm sm:mx-6">
              <summary className="cursor-pointer font-semibold">
                CMS access &amp; publishing guidelines
              </summary>
              <p className="mt-3">
                Your workspace includes {pages.map((p) => p.title).join(', ')}.
                Use only the actions available in these sections.
              </p>
              <p className="my-3 font-medium">{publishingRule}</p>
              <dl className="grid gap-3 sm:grid-cols-2">
                {publishingGuide.map(([title, description]) => (
                  <div key={title}>
                    <dt className="font-medium">{title}</dt>
                    <dd className="text-muted-foreground">{description}</dd>
                  </div>
                ))}
              </dl>
            </details>
          )}
          <Suspense
            key={pathname}
            fallback={<AdminLoading label={'Loading ' + pageTitle} />}
          >
            <Outlet />
          </Suspense>
        </main>
        <MobileAdminNav />
      </div>
    </div>
  );
}

// Never reuse a previous account's drafts or sensitive query results. A fresh
// cache also prevents admin-only content from leaking into public query keys.
function WorkspaceCache() {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            staleTime: 30_000,
            gcTime: 300_000,
            refetchOnReconnect: true,
          },
          mutations: { retry: false, networkMode: 'always' },
        },
      })
  );
  useEffect(() => () => client.clear(), [client]);
  return (
    <QueryClientProvider client={client}>
      <AdminWorkspace />
    </QueryClientProvider>
  );
}

export default function AdminLayout() {
  const { isAdmin, can, isLoading, accessKey, isEditorPortal } = useAdminAuth();
  const { pathname, search } = useLocation();
  if (isLoading) return <AdminLoading label="Checking access" />;
  const { pages, home } = allowedNavigation(isAdmin, can);
  if (!home)
    return (
      <Navigate
        to={isEditorPortal ? '/cms/login' : '/admin/login'}
        replace
        state={{ from: pathname + search }}
      />
    );
  const page = pages.find((page) => page.url === pathname.replace(/\/+$/, ''));
  // Authorize before mounting the outlet, including for pasted deep links.
  if (!page) return <Navigate to={home} replace />;
  return <WorkspaceCache key={accessKey} />;
}

// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminAuthProvider } from './AdminAuthProvider';
import AdminLogin from './AdminLogin';
import { adminPages, allowedNavigation } from './navigation';

const auth = vi.hoisted(() => ({
  onAuthStateChange: vi.fn(),
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
}));
const access = vi.hoisted(() => vi.fn());
vi.mock('@/services/supabase/client', () => ({ supabase: { auth } }));
vi.mock('@/services/supabase/cms', () => ({ fetchAccess: access }));

describe('CMS navigation', () => {
  it('limits even unexpected server grants to the four publishing sections', () => {
    const nav = allowedNavigation(false, () => true);
    expect(nav.pages.map((p) => p.segment)).toEqual([
      'blogs',
      'news',
      'gallery',
      'testimonials',
    ]);
    expect(nav.shortcuts).toEqual([]);
    expect(nav.create).toHaveLength(4);
    expect(nav.create.every((a) => a.url.startsWith('/cms/dashboard/'))).toBe(
      true
    );
    expect(nav.groups.flatMap((g) => g.items)).toEqual(nav.pages);
  });
  it('requires read permission for routes and create permission for shortcuts', () => {
    const nav = allowedNavigation(false, (p) =>
      ['gallery.read', 'news.create', 'fees.read'].includes(p)
    );
    expect(nav.pages.map((p) => p.segment)).toEqual(['gallery']);
    expect(nav.create).toEqual([]);
    expect(nav.groups.map((g) => g.group)).toEqual(['Website']);
  });
  it('preserves all administrator pages', () => {
    expect(allowedNavigation(true, () => false).pages).toEqual(adminPages);
  });
});

function Destination() {
  const { pathname, search } = useLocation();
  return <output>{pathname + search}</output>;
}

describe('workspace sign-in', () => {
  const container = document.createElement('div');
  let root: ReturnType<typeof createRoot>;
  let client: QueryClient;
  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    document.body.append(container);
    root = createRoot(container);
    client = new QueryClient();
    auth.onAuthStateChange.mockImplementation((callback) => {
      callback('INITIAL_SESSION', null);
      auth.signInWithPassword.mockImplementation(async ({ email }) => {
        callback('SIGNED_IN', { user: { email, id: 'fixture' } });
        return { error: null };
      });
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    });
  });
  afterEach(() => {
    act(() => root.unmount());
    client.clear();
    container.remove();
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  async function login(
    id: string,
    isAdmin: boolean,
    permissions: string[],
    editor = !isAdmin
  ) {
    access.mockResolvedValue({ is_admin: isAdmin, permissions });
    await act(async () =>
      root.render(
        <QueryClientProvider client={client}>
          <MemoryRouter
            initialEntries={[
              {
                pathname: '/admin/login',
                state: { from: '/admin/dashboard/fees?tab=stats' },
              },
            ]}
          >
            <AdminAuthProvider
              editorClient={
                editor
                  ? ({
                      auth,
                    } as unknown as import('@supabase/supabase-js').SupabaseClient<
                      import('@/services/supabase/types').Database
                    >)
                  : undefined
              }
            >
              <Routes>
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route path="*" element={<Destination />} />
              </Routes>
            </AdminAuthProvider>
          </MemoryRouter>
        </QueryClientProvider>
      )
    );
    const form = container.querySelector('form')!;
    form.querySelector<HTMLInputElement>('[name=login]')!.value = id;
    form.querySelector<HTMLInputElement>('[name=password]')!.value = 'fixture';
    await act(async () => form.requestSubmit());
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(access).toHaveBeenCalledOnce();
  }

  it('returns administrators to their requested page', async () => {
    await login('Admin@Example.org', true, []);
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'admin@example.org',
      password: 'fixture',
    });
    expect(container.textContent).toBe('/admin/dashboard/fees?tab=stats');
  });
  it('redirects editors away from a requested fee page', async () => {
    await login('Editor01', false, ['news.read']);
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'editor01@student.gsai.app',
      password: 'fixture',
    });
    expect(container.textContent).toBe('/cms/dashboard/news');
  });
  it('rejects an editor session at the admin sign-in', async () => {
    await login('editor@example.org', false, ['news.read'], false);
    expect(container.textContent).toContain('Administrator access required');
  });
  it('keeps unassigned students out of the workspace', async () => {
    await login('Student02', false, []);
    expect(container.textContent).toContain('No CMS access');
  });
});

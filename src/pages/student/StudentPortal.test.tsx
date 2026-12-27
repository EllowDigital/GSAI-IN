// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import StudentPortal from './StudentPortal';

const api = vi.hoisted(() => ({
  auth: { onAuthStateChange: vi.fn() },
  from: vi.fn(),
  channel: vi.fn(() => ({
    on() {
      return this;
    },
    subscribe() {
      return this;
    },
  })),
  removeChannel: vi.fn(),
}));
const adminQuery = vi.hoisted(() => vi.fn());
vi.mock('@/services/supabase/client', () => ({
  supabase: { from: adminQuery },
}));
vi.mock('@/services/supabase/studentClient', () => ({ studentSupabase: api }));

let root: ReturnType<typeof createRoot>;
let container: HTMLDivElement;
let changeAccount: (id: string | null, setup?: boolean) => void;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  let current: string | null = null;
  api.auth.onAuthStateChange.mockImplementation((callback) => {
    changeAccount = (id, setup = false) => {
      current = id;
      callback(
        id ? 'SIGNED_IN' : 'SIGNED_OUT',
        id
          ? { user: { id, user_metadata: { require_password_setup: setup } } }
          : null
      );
    };
    callback('INITIAL_SESSION', null);
    return { data: { subscription: { unsubscribe: vi.fn() } } };
  });
  api.from.mockImplementation((table: string) => {
    const rows: Record<string, unknown> = {
      student_portal_accounts: {
        student_id: current,
        login_id: current,
        students: { name: current, program: 'Karate' },
      },
      news: [{ id: 'news', title: 'Academy open day', date: '2026-12-25' }],
      fees: [
        {
          id: current,
          monthly_fee: 500,
          paid_amount: 500,
          balance_due: 0,
          status: 'paid',
          month: 12,
          year: 2026,
          program_name: current + ' training',
        },
      ],
    };
    const query = new Proxy(
      {},
      {
        get(_, key) {
          if (key === 'then')
            return (resolve: (value: unknown) => void) =>
              resolve({ data: rows[table] ?? [], error: null });
          if (key === 'maybeSingle')
            return async () => ({ data: rows[table] ?? null, error: null });
          return () => query;
        },
      }
    );
    return query;
  });
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});
async function openPortal() {
  await act(async () =>
    root.render(
      <HelmetProvider>
        <MemoryRouter initialEntries={['/student/dashboard']}>
          <Routes>
            <Route path="/student/*" element={<StudentPortal />} />
          </Routes>
        </MemoryRouter>
      </HelmetProvider>
    )
  );
}
async function see(text: string) {
  for (
    let attempt = 0;
    attempt < 250 && !container.textContent?.includes(text);
    attempt++
  ) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 15));
    });
  }
  expect(container.textContent).toContain(text);
}
it('keeps publishing out of the student portal and clears private data on account changes', async () => {
  await openPortal();
  await see('Student ID');
  await act(async () => changeAccount('First'));
  await see('Academy open day');
  expect(
    container.querySelector('a[href^="/cms"], a[href^="/admin"]')
  ).toBeNull();
  expect(api.from).not.toHaveBeenCalledWith('fees');
  const fees = Array.from(container.querySelectorAll('[role=tab]')).find(
    (t) => t.textContent === 'Fees'
  );
  expect(fees).toBeDefined();
  await act(async () => {
    fees!.dispatchEvent(
      new MouseEvent('mousedown', { bubbles: true, button: 0 })
    );
  });
  await see('First training');
  await act(async () => changeAccount('Second'));
  expect(container.textContent).not.toContain('First');
  await see('Second training');
  expect(api.removeChannel).toHaveBeenCalledTimes(1);
  await act(async () => changeAccount(null));
  await see('Student ID');
  expect(container.textContent).not.toContain('Second');
  expect(api.removeChannel).toHaveBeenCalledTimes(2);
  expect(adminQuery).not.toHaveBeenCalled();
}, 15000);

it('requires first-time password setup before loading private records', async () => {
  await openPortal();
  await act(async () => changeAccount('New', true));
  await see('Confirm Password');
  expect(api.from).not.toHaveBeenCalled();
  await act(async () => changeAccount('New'));
  await see('Welcome, New');
  expect(api.from).toHaveBeenCalledWith('student_portal_accounts');
});

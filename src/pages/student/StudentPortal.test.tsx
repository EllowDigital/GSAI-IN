// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import StudentPortal from './StudentPortal';

const api = vi.hoisted(() => ({
  auth: {
    onAuthStateChange: vi.fn(),
    signInWithPassword: vi.fn(),
    setSession: vi.fn(),
    getSession: vi.fn(),
    refreshSession: vi.fn(),
  },
  functions: { invoke: vi.fn() },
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
let changeAccount: (
  id: string | null,
  setup?: boolean,
  serverSetup?: boolean
) => void;

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  let current: string | null = null;
  api.auth.onAuthStateChange.mockImplementation((callback) => {
    changeAccount = (id, setup = false, serverSetup = false) => {
      current = id;
      callback(
        id ? 'SIGNED_IN' : 'SIGNED_OUT',
        id
          ? {
              user: {
                id,
                app_metadata: { gsai_setup: serverSetup },
                user_metadata: { require_password_setup: setup },
              },
            }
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
async function openPortal(path = '/student/dashboard') {
  await act(async () =>
    root.render(
      <HelmetProvider>
        <MemoryRouter initialEntries={[path]}>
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

it.each([true, false])(
  'requires server setup before profile access for PIN or legacy code (PIN %s)',
  async (pin) => {
    const fill = async (selector: string, value: string) => {
      const input = container.querySelector<HTMLInputElement>(selector)!;
      await act(async () => {
        Object.getOwnPropertyDescriptor(
          HTMLInputElement.prototype,
          'value'
        )!.set!.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
    };
    const submit = async () =>
      act(async () => {
        container
          .querySelector('form')!
          .dispatchEvent(
            new Event('submit', { bubbles: true, cancelable: true })
          );
      });
    const id = pin ? 'GSAI-27-001' : 'GSAI-2027-0001';
    const email = id.toLowerCase() + '@student.gsai.app';
    const code = pin ? '6842' : '0123456789abcdef01234567';
    if (pin) {
      api.functions.invoke.mockResolvedValueOnce({
        data: { access_token: 'access', refresh_token: 'refresh' },
      });
      api.auth.setSession.mockImplementationOnce(async () => {
        changeAccount('New', false, true);
        return { data: { session: { user: { email } } } };
      });
    } else
      api.auth.signInWithPassword.mockImplementationOnce(async () => {
        changeAccount('New', false, true);
        return { error: null };
      });
    api.auth.getSession.mockResolvedValueOnce({
      data: {
        session: { user: { email, app_metadata: { gsai_setup: true } } },
      },
    });
    api.functions.invoke.mockResolvedValueOnce({
      data: { success: true },
      error: null,
    });
    api.auth.refreshSession.mockImplementationOnce(async () => {
      changeAccount('New');
      return {
        data: {
          session: { user: { email, app_metadata: { gsai_setup: false } } },
        },
      };
    });
    await openPortal();
    await see('Student ID');
    await fill('#loginId', id);
    await fill('#password', 'GSAI-STUDENT-2027');
    await see(pin ? 'First-login PIN' : 'First-login code');
    await submit();
    expect(api.auth.signInWithPassword).not.toHaveBeenCalled();
    await fill('#activation', code);
    await submit();
    if (pin) {
      expect(api.auth.signInWithPassword).not.toHaveBeenCalled();
      expect(api.functions.invoke).toHaveBeenCalledWith(
        'reset-student-password',
        expect.objectContaining({
          body: {
            action: 'verify-pin',
            login_id: id,
            temporary_password: 'GSAI-STUDENT-2027',
            pin: code,
          },
        })
      );
      expect(api.auth.setSession).toHaveBeenCalledWith({
        access_token: 'access',
        refresh_token: 'refresh',
      });
    } else
      expect(api.auth.signInWithPassword).toHaveBeenCalledWith({
        email,
        password: 'GSAI-STUDENT-2027!' + code,
      });
    await see('Confirm Password');
    expect(api.from).not.toHaveBeenCalled();
    await fill('#new-password', 'Test-Value-123!');
    await fill('#confirm-password', 'Test-Value-123!');
    await submit();
    expect(api.functions.invoke).toHaveBeenCalledWith(
      'reset-student-password',
      expect.objectContaining({
        body: { action: 'complete-setup', new_password: 'Test-Value-123!' },
      })
    );
    await see('Welcome, New');
    expect(adminQuery).not.toHaveBeenCalled();
  },
  15000
);

it('returns to the requested fees tab after signing in from an email', async () => {
  await openPortal('/student/dashboard?tab=fees');
  await see('Student ID');
  await act(async () => changeAccount('Family'));
  await see('Family training');
  expect(
    container.querySelector('[role=tab][aria-selected=true]')?.textContent
  ).toBe('Fees');
  expect(adminQuery).not.toHaveBeenCalled();
}, 15000);

it('provides PIN visibility toggle, help guidance, friendly errors, and offline detection on login', async () => {
  const fill = async (selector: string, value: string) => {
    const input = container.querySelector<HTMLInputElement>(selector)!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value'
      )!.set!.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  };

  api.auth.signInWithPassword.mockRejectedValueOnce(
    Object.assign(new Error('Invalid login credentials'), { status: 400 })
  );

  await openPortal('/student/login');
  await see('Student sign-in');

  await fill('#loginId', 'GSAI-27-001');
  await see('ID format ready');
  await fill('#password', 'MyPassword1!');

  const togglePw = container.querySelector<HTMLButtonElement>(
    'button[aria-label="Show password"]'
  )!;
  expect(togglePw.getAttribute('aria-pressed')).toBe('false');
  await act(async () => togglePw.click());
  expect(container.querySelector<HTMLInputElement>('#password')!.type).toBe(
    'text'
  );

  await act(async () => {
    container
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  await see(
    'Incorrect Student ID or password. Please check your details and try again.'
  );

  await fill('#password', 'GSAI-STUDENT-2027');
  await see('First-time activation');
  const togglePin = container.querySelector<HTMLButtonElement>(
    'button[aria-label="Show PIN"]'
  )!;
  expect(container.querySelector<HTMLInputElement>('#activation')!.type).toBe(
    'password'
  );
  await act(async () => togglePin.click());
  expect(container.querySelector<HTMLInputElement>('#activation')!.type).toBe(
    'text'
  );

  const helpBtn = container.querySelector<HTMLButtonElement>(
    'button[aria-controls="student-login-help"]'
  )!;
  expect(helpBtn.getAttribute('aria-expanded')).toBe('false');
  await act(async () => helpBtn.click());
  expect(helpBtn.getAttribute('aria-expanded')).toBe('true');
  expect(container.querySelector('a[href="/enroll"]')).not.toBeNull();
  expect(
    container.querySelector('a[href^="/cms"], a[href^="/admin"]')
  ).toBeNull();

  const onlineSpy = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  await act(async () => {
    window.dispatchEvent(new Event('offline'));
  });
  await see('You are offline. Reconnect to the internet to sign in.');
  onlineSpy.mockRestore();
});

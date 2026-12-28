import { studentPath } from './navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from '@tanstack/react-query';
import type { Session } from '@supabase/supabase-js';
import { studentSupabase } from '@/services/supabase/studentClient';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/useToast';
import { withTimeout } from '@/utils/withTimeout';
import { StudentAuthContext } from './StudentAuthContext';

function StudentSession({
  session,
  children,
}: {
  session: Session | null;
  children: ReactNode;
}) {
  // A student and their data leave memory together, even during cross-tab sign-out.
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60000,
            retry: 1,
            refetchOnReconnect: 'always',
            refetchOnWindowFocus: true,
          },
          mutations: { retry: false, networkMode: 'always' },
        },
      })
  );
  useEffect(() => () => client.clear(), [client]);
  const { pathname, search } = useLocation();
  const setup = !!(
    session?.user.app_metadata?.gsai_setup ||
    session?.user.user_metadata?.require_password_setup
  );
  const profile = useQuery(
    {
      queryKey: ['student-account', session?.user.id],
      enabled: !!session && !setup,
      networkMode: 'always',
      refetchOnWindowFocus: 'always',
      queryFn: async ({ signal }) => {
        const { data, error } = await withTimeout(
          studentSupabase
            .from('student_portal_accounts')
            .select('student_id,login_id,students(name,program)')
            .eq('auth_user_id', session!.user.id)
            .abortSignal(signal)
            .maybeSingle(),
          15000,
          'Student profile request timed out.'
        );
        if (error) throw error;
        if (!data?.students) throw new Error('Student account not linked');
        return {
          studentId: data.student_id,
          loginId: data.login_id.toUpperCase(),
          studentName: data.students.name,
          program: data.students.program,
        };
      },
    },
    client
  );

  async function signIn(loginId: string, password: string, pin?: string) {
    if (pin) {
      const { data, error } = await studentSupabase.functions.invoke(
        'reset-student-password',
        {
          body: {
            action: 'verify-pin',
            login_id: loginId.trim(),
            temporary_password: password,
            pin,
          },
          timeout: 20000,
        }
      );
      if (error || !data?.access_token || !data?.refresh_token) {
        if (error?.context instanceof Response && error.context.status === 429)
          throw new Error('Too many attempts. Wait one minute and try again.');
        throw new Error(
          'Check your ID, temporary password and PIN. If the PIN has expired or was already used, ask the academy for a new one.'
        );
      }
      const session = await studentSupabase.auth.setSession({
        access_token: data.access_token,
        refresh_token: data.refresh_token,
      });
      if (session.error || !session.data.session)
        throw new Error(
          'Could not start your session. Ask the academy for a new PIN.'
        );
      return;
    }
    const email = loginId.trim().toLowerCase() + '@student.gsai.app';
    const { error } = await withTimeout(
      studentSupabase.auth.signInWithPassword({ email, password }),
      15000,
      'Sign-in timed out. Please try again.'
    );
    if (error) throw error;
  }
  async function signOut() {
    try {
      const { error } = await studentSupabase.auth.signOut({ scope: 'local' });
      if (error) throw error;
    } catch {
      toast.error('Unable to sign out. Check your connection and try again.');
    }
  }

  if (!session && /^\/student\/(dashboard|set-password)\/?$/i.test(pathname))
    return <Navigate to={studentPath('login', search)} replace />;
  if (setup && pathname !== '/student/set-password')
    return <Navigate to={studentPath('set-password', search)} replace />;
  if (session && !setup) {
    if (profile.isPending) return <LoadingStudent />;
    if (profile.isError || !profile.data)
      return (
        <main className="grid min-h-dvh place-items-center bg-slate-50 px-5">
          <div
            role="alert"
            className="max-w-sm space-y-4 rounded-2xl border bg-white p-6"
          >
            <h1 className="text-xl font-bold">
              Couldn’t load your student account
            </h1>
            <p className="text-sm text-muted-foreground">
              Check your connection or ask the academy to confirm that your
              login is linked to your profile.
            </p>
            <div className="flex gap-2">
              <Button
                disabled={profile.isFetching}
                onClick={() => void profile.refetch()}
              >
                Try again
              </Button>
              <Button variant="outline" onClick={signOut}>
                Sign out
              </Button>
            </div>
          </div>
        </main>
      );
    if (pathname !== '/student/dashboard')
      return <Navigate to={studentPath('dashboard', search)} replace />;
  }
  return (
    <StudentAuthContext.Provider
      value={{
        session,
        profile: profile.data ?? null,
        isLoading: false,
        isAuthenticated: !!session && !!profile.data && !setup,
        signIn,
        signOut,
      }}
    >
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </StudentAuthContext.Provider>
  );
}

function LoadingStudent() {
  return (
    <div
      role="status"
      className="grid min-h-dvh place-items-center bg-slate-50 text-sm text-slate-600"
    >
      Opening student portal…
    </div>
  );
}

export function StudentAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>();
  useEffect(() => {
    try {
      localStorage.removeItem('gsai-student-profile-cache');
    } catch {
      /* Storage may be disabled. */
    }
    const {
      data: { subscription },
    } = studentSupabase.auth.onAuthStateChange((_event, next) =>
      setSession(next)
    );
    return () => subscription.unsubscribe();
  }, []);
  if (session === undefined) return <LoadingStudent />;
  return (
    <StudentSession key={session?.user.id ?? 'guest'} session={session}>
      {children}
    </StudentSession>
  );
}

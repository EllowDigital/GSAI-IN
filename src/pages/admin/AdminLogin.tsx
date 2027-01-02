import { InstallApp } from '@/components/common/InstallApp';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAdminAuth } from './AdminAuthProvider';
import { allowedNavigation } from './navigation';

export default function AdminLogin() {
  const {
    signIn,
    signOut,
    session,
    isAdmin,
    isEditorPortal,
    isLoading,
    can,
    accessError,
    retryAccess,
  } = useAdminAuth();
  const [pending, setPending] = useState(false);
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  const { state } = useLocation();
  useEffect(() => {
    document.title = isEditorPortal
      ? 'Sign in | Ghatak Sports Academy India CMS'
      : 'Sign in | Ghatak Sports Academy India Admin';
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, [isEditorPortal]);
  const { pages, home } = allowedNavigation(isAdmin, can);
  if (home) {
    const from = typeof state?.from === 'string' ? state.from : '';
    const allowed = pages.some((page) => page.url === from.split('?')[0]);
    return <Navigate to={allowed ? from : home} replace />;
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !online) return;
    const data = new FormData(event.currentTarget);
    setError('');
    setPending(true);
    try {
      await signIn(String(data.get('login')), String(data.get('password')));
    } catch (reason) {
      const status = (reason as { status?: number })?.status;
      setError(
        status === 429
          ? 'Too many attempts. Wait a few minutes before trying again.'
          : status === 400 || status === 401 || status === 422
            ? isEditorPortal
              ? 'Check your student ID and password.'
              : 'Check your email and password.'
            : 'Unable to sign in. Check your connection and try again.'
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <main className="admin-login grid min-h-dvh place-items-center bg-slate-100 px-4 py-8 text-foreground">
      <section className="min-h-[32rem] w-full max-w-[27rem] rounded-2xl border bg-white p-5 shadow-xl shadow-slate-900/10 sm:p-9">
        <div className="mb-8 flex items-center gap-3">
          <img
            src="/assets/images/logo.webp"
            width="52"
            height="52"
            alt="Ghatak Sports Academy India"
          />
          <div>
            <p className="text-base font-bold">Ghatak Sports Academy India</p>
            <p className="text-sm text-muted-foreground">
              {isEditorPortal ? 'Website CMS' : 'Administration'}
            </p>
          </div>
        </div>
        {isLoading ? (
          <p role="status" className="flex items-center gap-2 text-sm">
            <Loader2 className="h-4 w-4 animate-spin" />
            Checking access…
          </p>
        ) : session ? (
          <div className="space-y-4">
            <ShieldCheck className="h-7 w-7 text-primary" />
            <h1 className="text-xl font-bold">
              {accessError
                ? 'Access check failed'
                : isEditorPortal
                  ? 'No CMS access'
                  : 'Administrator access required'}
            </h1>
            <p role="alert" className="text-sm text-muted-foreground">
              {accessError
                ? 'Check your connection and try again.'
                : isEditorPortal
                  ? 'Only assigned editors can open the website CMS. Ask an administrator to check your permissions.'
                  : 'Sign in with an administrator account. Website editors have a separate sign-in.'}
            </p>
            <div className="flex flex-wrap gap-2">
              {isEditorPortal && (
                <Link className="underline" to="/student/login">
                  Set up your student password
                </Link>
              )}
              {!isEditorPortal && !accessError && (
                <Button asChild>
                  <Link to="/cms/login">Editor sign-in</Link>
                </Button>
              )}
              <Button onClick={retryAccess}>Check again</Button>
              <Button variant="outline" onClick={() => void signOut()}>
                Sign out
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5">
            <h1 className="text-2xl font-bold tracking-tight">
              {isEditorPortal ? 'Editor sign-in' : 'Administrator sign-in'}
            </h1>
            <p className="text-sm text-muted-foreground">
              {isEditorPortal
                ? 'Use your student ID and personal password. Complete first-time password setup in the student portal before signing in here.'
                : 'Use your academy administrator email and password.'}
            </p>
            <label className="block text-sm font-medium">
              {isEditorPortal ? 'Student login ID' : 'Administrator email'}
              <Input
                name="login"
                type={isEditorPortal ? 'text' : 'email'}
                required
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                className="mt-2 h-11 text-base"
              />
            </label>
            <div>
              <label className="text-sm font-medium" htmlFor="password">
                Password
              </label>
              <div className="relative mt-2">
                <Input
                  id="password"
                  name="password"
                  type={show ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  className="h-11 pr-12 text-base"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground"
                  aria-label={show ? 'Hide password' : 'Show password'}
                  aria-pressed={show}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            {(!online || error) && (
              <p role="alert" className="text-sm text-destructive">
                {online ? error : 'Reconnect to sign in.'}
              </p>
            )}
            <Button
              type="submit"
              disabled={pending || !online}
              className="h-11 w-full"
            >
              {pending ? (
                <>
                  <Loader2 className="animate-spin" />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in <ArrowRight />
                </>
              )}
            </Button>
          </form>
        )}
        <InstallApp />
        <Link
          className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary"
          to="/"
        >
          <ArrowLeft size={16} />
          Back to website
        </Link>
      </section>
    </main>
  );
}

import { InstallApp } from '@/components/common/InstallApp';
import React, { useEffect, useState } from 'react';
import { useStudentAuth } from './StudentAuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Loader2,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  AlertCircle,
  WifiOff,
  KeyRound,
  UserRound,
  Trophy,
  CalendarDays,
  IndianRupee,
  HelpCircle,
  ChevronDown,
  Phone,
  Mail,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  BeltLadder,
  LoopBackdrop,
  ProgressOrbit,
  TrainingPulse,
} from '@/components/student/StudentArt';
import Seo from '@/components/seo/Seo';
import { BRAND, PHONE } from '@/seo/identity';
import { ACADEMY_CONTACT_EMAIL } from '@/config/contact';

function formatStudentLoginError(err: unknown, temporary: boolean): string {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return 'You appear to be offline. Reconnect to sign in.';
  }

  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: number }).status)
      : undefined;
  const rawMessage = err instanceof Error ? err.message : '';
  const lower = rawMessage.toLowerCase();

  if (
    status === 429 ||
    lower.includes('too many') ||
    lower.includes('rate limit')
  ) {
    return 'Too many sign-in attempts. Please wait a minute and try again.';
  }

  if (
    status === 400 ||
    status === 401 ||
    status === 422 ||
    lower.includes('invalid login credentials')
  ) {
    return temporary
      ? 'Check your Student ID, temporary password, and first-login code.'
      : 'Incorrect Student ID or password. Please check your details and try again.';
  }

  if (
    lower.includes('timed out') ||
    lower.includes('timeout') ||
    lower.includes('failed to fetch') ||
    lower.includes('network')
  ) {
    return 'Could not reach the academy server. Check your connection and try again.';
  }

  return rawMessage || 'Sign-in failed. Please try again.';
}

const PORTAL_HIGHLIGHTS = [
  {
    icon: Trophy,
    title: 'Competitions & certificates',
    detail: 'Register for tournaments and download official certificates.',
  },
  {
    icon: CalendarDays,
    title: 'Exams, belts & attendance',
    detail: 'Follow belt promotion milestones and upcoming grading dates.',
  },
  {
    icon: IndianRupee,
    title: 'Fee history & receipts',
    detail: 'View monthly payment records and download private receipts.',
  },
] as const;

const BrandingPanel = () => (
  <aside
    aria-label="Student portal overview"
    className="student-panel hidden p-10 shadow-xl shadow-black/40 lg:flex lg:flex-col lg:justify-between xl:p-12"
  >
    <LoopBackdrop />
    <ProgressOrbit className="absolute -right-14 -top-14 z-0 w-64 opacity-70" />
    <TrainingPulse className="absolute inset-x-0 bottom-2 z-0 h-8 w-full opacity-70" />

    <div>
      <div className="flex items-center gap-3.5">
        <img
          src="/assets/images/logo.webp"
          width="56"
          height="56"
          className="h-14 w-14 rounded-2xl bg-white p-1.5 shadow-sm"
          alt={BRAND}
        />
        <div>
          <p className="student-eyebrow">Student Portal</p>
          <p className="text-base font-bold">{BRAND}</p>
        </div>
      </div>

      <h2 className="student-display mt-9 max-w-md text-4xl xl:text-5xl">
        Your training dashboard, all in one place.
      </h2>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
        Sign in with your academy Student ID to check notices, follow belt
        progression, register for events, and view fee receipts.
      </p>

      <ul className="mt-8 space-y-3">
        {PORTAL_HIGHLIGHTS.map(({ icon: Icon, title, detail }) => (
          <li key={title} className="student-tile flex items-start gap-3.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold">{title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {detail}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>

    <div className="mb-6 mt-8 flex items-center gap-4 rounded-2xl border border-primary/25 bg-background/70 p-4">
      <BeltLadder className="h-12 w-20 shrink-0" />
      <div>
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          First-time login takes 3 quick steps
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          Enter your <strong className="text-foreground">Student ID</strong> and{' '}
          <strong className="text-foreground">temporary password</strong>,
          verify the{' '}
          <strong className="text-foreground">4-digit email PIN</strong>, then
          create your personal password.
        </p>
      </div>
    </div>
  </aside>
);

export default function StudentLogin() {
  const { signIn, isLoading, isAuthenticated } = useStudentAuth();

  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const trimmedLoginId = loginId.trim();
  const temporary = /^GSAI-STUDENT-[A-Z0-9]{4,12}$/i.test(password.trim());
  const usePin = /^GSAI-\d{2}-\d{3,}$/i.test(trimmedLoginId);
  const isRecognizedId = /^GSAI-\d{2,4}-\d{3,}$/i.test(trimmedLoginId);

  const [showPassword, setShowPassword] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [online, setOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  if (isAuthenticated) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || isLoading || !online) return;

    setError(null);

    if (!trimmedLoginId) {
      setError('Enter your Student ID to continue.');
      return;
    }

    setSubmitting(true);

    try {
      if (temporary && usePin) {
        if (!/^\d{4}$/.test(code)) {
          throw new Error(
            'Enter the four-digit PIN from your latest academy email.'
          );
        }
        await signIn(trimmedLoginId, password, code);
        return;
      }
      // Existing accounts keep their original high-entropy activation codes.
      if (temporary && !/^[a-f0-9]{24}$/i.test(code.trim())) {
        throw new Error('Enter the first-login code from your approval email.');
      }
      await signIn(
        trimmedLoginId,
        temporary ? password + '!' + code.trim().toLowerCase() : password
      );
    } catch (err: unknown) {
      setError(formatStudentLoginError(err, temporary));
    } finally {
      setSubmitting(false);
    }
  };

  const isDisabled = isLoading || submitting;
  const telHref = 'tel:' + PHONE.replace(/[^\d+]/g, '');

  return (
    <div className="student-entry student-stage min-h-dvh font-sans selection:bg-primary/30">
      <Seo noIndex title="Student Login" />
      <main className="mx-auto grid min-h-dvh w-full max-w-6xl grid-cols-[minmax(0,1fr)] items-center gap-8 px-4 py-6 sm:px-6 sm:py-10 lg:grid-cols-[1.02fr_0.98fr] lg:items-stretch lg:gap-10 lg:px-10">
        {/* Left Side: Academy Overview */}
        <BrandingPanel />

        {/* Right Side: Interactive Form */}
        <section
          aria-labelledby="student-signin-heading"
          className="mx-auto w-full max-w-md self-center animate-in fade-in slide-in-from-bottom-4 duration-500"
        >
          {/* Compact Mobile Header */}
          <div className="student-panel mb-4 flex items-center justify-between gap-3 px-4 py-4 lg:hidden">
            <LoopBackdrop />
            <div className="flex min-w-0 items-center gap-3">
              <img
                src="/assets/images/logo.webp"
                width="40"
                height="40"
                className="h-10 w-10 shrink-0 rounded-lg bg-white object-contain p-0.5"
                alt={BRAND}
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">{BRAND}</p>
                <p className="text-xs font-semibold text-primary">
                  Student Portal
                </p>
              </div>
            </div>
            <Link
              to="/student"
              className="inline-flex min-h-10 shrink-0 items-center rounded-lg border border-border bg-background/60 px-3 text-xs font-semibold transition-colors hover:border-primary/60"
            >
              Overview
            </Link>
          </div>

          <div className="rounded-3xl border border-border bg-card p-5 shadow-2xl shadow-black/40 sm:p-9">
            {/* Header */}
            <div className="mb-7 space-y-2.5 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
                <GraduationCap className="h-7 w-7" aria-hidden="true" />
              </div>
              <h1
                id="student-signin-heading"
                className="student-display text-3xl sm:text-4xl"
              >
                Student sign-in
              </h1>
              <p className="text-sm font-medium text-muted-foreground">
                Sign in with your Student ID to access your dashboard
              </p>
            </div>

            {!online && (
              <div
                role="status"
                aria-live="polite"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-200"
              >
                <WifiOff
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-300"
                  aria-hidden="true"
                />
                <span className="font-medium">
                  You are offline. Reconnect to the internet to sign in.
                </span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="loginId"
                    className="text-sm font-semibold text-foreground"
                  >
                    Student ID
                  </label>
                  {isRecognizedId && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      ID format ready
                    </span>
                  )}
                </div>
                <div className="relative">
                  <UserRound
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="loginId"
                    type="text"
                    value={loginId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      const nextUsePin = /^GSAI-\d{2}-\d{3,}$/i.test(
                        nextId.trim()
                      );
                      setLoginId(nextId);
                      if (nextUsePin !== usePin) setCode('');
                      if (error) setError(null);
                    }}
                    placeholder="e.g. GSAI-27-001"
                    required
                    autoComplete="username"
                    autoCapitalize="characters"
                    spellCheck={false}
                    autoFocus
                    disabled={isDisabled}
                    aria-describedby="login-id-hint"
                    className="h-12 rounded-xl bg-background pl-10 font-mono text-base tracking-wide transition-all focus-visible:ring-2 focus-visible:ring-primary/40 sm:text-sm"
                  />
                </div>
                <p id="login-id-hint" className="text-xs text-muted-foreground">
                  Use the ID issued in your admission email (for example{' '}
                  <span className="font-mono font-medium text-muted-foreground">
                    GSAI-27-001
                  </span>
                  ).
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="password"
                  className="block text-sm font-semibold text-foreground"
                >
                  Password
                </label>
                <div className="relative">
                  <KeyRound
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Enter password or temporary password"
                    required
                    autoComplete="current-password"
                    disabled={isDisabled}
                    className="h-12 rounded-xl bg-background pl-10 pr-12 text-base transition-all focus-visible:ring-2 focus-visible:ring-primary/40 sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {temporary && (
                <div className="space-y-2 rounded-2xl border border-primary/30 bg-primary/10 p-4 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="activation"
                      className="text-sm font-semibold text-foreground"
                    >
                      {usePin ? 'First-login PIN' : 'First-login code'}
                    </label>
                    <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
                      First-time activation
                    </span>
                  </div>
                  <div className="relative">
                    <Input
                      id="activation"
                      value={code}
                      onChange={(e) => {
                        setCode(
                          usePin
                            ? e.target.value.replace(/\D/g, '').slice(0, 4)
                            : e.target.value
                        );
                        if (error) setError(null);
                      }}
                      type={usePin && !showCode ? 'password' : 'text'}
                      disabled={isDisabled}
                      inputMode={usePin ? 'numeric' : 'text'}
                      aria-describedby="pin-hint"
                      placeholder={
                        usePin ? '4-digit PIN' : '24-character email code'
                      }
                      className={
                        usePin
                          ? 'h-12 rounded-xl bg-background pr-12 font-mono text-xl tracking-[0.4em]'
                          : 'h-12 rounded-xl bg-background pr-12 font-mono text-sm'
                      }
                      autoComplete="one-time-code"
                      autoCapitalize="none"
                      spellCheck={false}
                      required
                      maxLength={usePin ? 4 : 24}
                    />
                    {usePin && (
                      <button
                        type="button"
                        onClick={() => setShowCode((prev) => !prev)}
                        aria-label={showCode ? 'Hide PIN' : 'Show PIN'}
                        aria-pressed={showCode}
                        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-xl text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {showCode ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    )}
                  </div>
                  <p
                    id="pin-hint"
                    className="text-xs leading-relaxed text-muted-foreground"
                  >
                    {usePin
                      ? 'Use the latest four-digit PIN within 15 minutes. After five incorrect attempts, ask the academy for a fresh PIN.'
                      : 'Copy the code from your original approval email. You only need it until you set your own password.'}
                  </p>
                </div>
              )}

              {/* Error Message */}
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/10 p-3.5 text-sm text-destructive animate-in fade-in slide-in-from-top-1"
                >
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-medium leading-snug">{error}</span>
                </div>
              )}

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={isDisabled || !online}
                className="h-12 w-full gap-2 rounded-xl text-base font-semibold shadow-md transition-all hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
              >
                {isDisabled ? (
                  <>
                    <Loader2
                      className="h-5 w-5 animate-spin"
                      aria-hidden="true"
                    />
                    {isLoading ? 'Checking session...' : 'Signing in...'}
                  </>
                ) : temporary ? (
                  <>
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                    Verify &amp; continue
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                    Sign in
                  </>
                )}
              </Button>
            </form>

            {/* Expandable Student Sign-In Help */}
            <div className="mt-6 rounded-2xl border border-border bg-muted/40">
              <button
                type="button"
                aria-expanded={helpOpen}
                aria-controls="student-login-help"
                onClick={() => setHelpOpen((prev) => !prev)}
                className="flex min-h-11 w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-semibold text-foreground transition-colors hover:text-primary"
              >
                <span className="inline-flex items-center gap-2">
                  <HelpCircle
                    className="h-4 w-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  First time here or need login help?
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
                    helpOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {helpOpen && (
                <div
                  id="student-login-help"
                  className="space-y-3 border-t border-border px-4 py-3.5 text-xs leading-relaxed text-muted-foreground"
                >
                  <p>
                    <strong className="text-foreground">
                      New portal account:
                    </strong>{' '}
                    Enter your Student ID and the temporary password (
                    <span className="font-mono text-foreground">
                      GSAI-STUDENT-…
                    </span>
                    ) from your welcome email to unlock the PIN field.
                  </p>
                  <p>
                    <strong className="text-foreground">
                      PIN expired or forgot password?
                    </strong>{' '}
                    Contact the academy office to request a new 4-digit PIN or
                    password reset.
                  </p>
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    <a
                      href={telHref}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                      {PHONE}
                    </a>
                    <a
                      href={`mailto:${ACADEMY_CONTACT_EMAIL}`}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 font-semibold text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      Email academy
                    </a>
                  </div>
                  <p className="pt-0.5">
                    Not enrolled yet?{' '}
                    <Link
                      to="/enroll"
                      className="font-semibold text-primary underline underline-offset-2 hover:text-primary/80"
                    >
                      Apply for admission
                    </Link>
                    .
                  </p>
                </div>
              )}
            </div>

            <InstallApp />

            {/* Footer Links */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-5 text-sm">
              <Link
                to="/"
                className="inline-flex min-h-10 items-center gap-1.5 font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Academy
                website
              </Link>
              <Link
                to="/student"
                className="hidden min-h-10 items-center font-medium text-muted-foreground transition-colors hover:text-primary lg:inline-flex"
              >
                Portal overview
              </Link>
            </div>

            <p className="mt-4 text-center text-xs font-medium text-muted-foreground">
              Powered by{' '}
              <a
                href="https://ellowdigital.space"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-foreground underline underline-offset-4 transition-colors hover:text-primary"
              >
                EllowDigital
              </a>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

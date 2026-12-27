import { InstallApp } from '@/components/common/InstallApp';
import React, { useState } from 'react';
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
  Info,
  AlertCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Seo from '@/components/seo/Seo';

const BrandingPanel = () => (
  <section className="hidden rounded-3xl bg-slate-900 p-10 text-white lg:block xl:p-14">
    <img
      src="/assets/images/logo.webp"
      width="68"
      height="68"
      className="mb-10 rounded-xl bg-white p-1"
      alt="GSAI"
    />
    <p className="mb-3 text-sm font-semibold tracking-wide text-teal-300">
      Ghatak Sports Academy India
    </p>
    <h1 className="text-4xl font-bold tracking-tight">
      Your training dashboard
    </h1>
    <p className="mt-4 text-slate-300">
      Read academy notices, find your next event and keep track of your
      progress.
    </p>
    <ul className="mt-9 space-y-4 border-t border-white/15 pt-6 text-sm">
      <li>Competition registration and certificates</li>
      <li>Exam reminders, belts and promotions</li>
      <li>Personal fee history and receipts</li>
    </ul>
  </section>
);

const studentPortalStructuredData = {
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: 'Ghatak Sports Student Portal Login',
  url: 'https://ghataksportsacademy.com/student/login',
  description:
    'Official Ghatak Sports student portal login page for Ghatak Sports Academy India.',
  isPartOf: {
    '@type': 'WebSite',
    name: 'Ghatak Sports Academy India',
    url: 'https://ghataksportsacademy.com',
  },
};
const studentPortalStructuredDataList = [studentPortalStructuredData];
const studentPortalKeywords = [
  'ghatak sports academy student portal',
  'ghatak sports student portal',
  'ghatak sports student login',
  'ghatak student login',
  'ghatak sports academy login',
  'ghatak sports student',
  'gsai student portal',
  'ghatak sports academy student dashboard',
];

export default function StudentLogin() {
  const { signIn, isLoading, isAuthenticated } = useStudentAuth();

  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const temporary = /^GSAI-STUDENT-\d{4}$/.test(password);
  const usePin = /^GSAI-\d{2}-\d{3,}$/i.test(loginId.trim());
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || isLoading) return;

    setError(null);
    setSubmitting(true);

    try {
      if (temporary && usePin) {
        if (!/^\d{4}$/.test(code))
          throw new Error(
            'Enter the four-digit PIN from your latest academy email.'
          );
        await signIn(loginId.trim(), password, code);
        return;
      }
      // Existing accounts keep their original high-entropy activation codes.
      if (temporary && !/^[a-f0-9]{24}$/i.test(code.trim()))
        throw new Error('Enter the first-login code from your approval email.');
      await signIn(
        loginId.trim(),
        temporary ? password + '!' + code.trim().toLowerCase() : password
      );
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Login failed. Please try again.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const isDisabled = isLoading || submitting;

  return (
    <div className="student-entry min-h-dvh bg-slate-50 font-sans text-slate-900 selection:bg-primary/20">
      <Seo
        title="Ghatak Sports Student Portal Login | GSAI"
        description="Login to the official Ghatak Sports student portal to view progress, fees, events, competitions, and announcements."
        canonical="/student/login"
        keywords={studentPortalKeywords}
        noIndex
        structuredData={studentPortalStructuredDataList}
      />
      <div className="mx-auto grid min-h-dvh w-full max-w-6xl items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:px-12">
        {/* Left Side: Static Branding */}
        <BrandingPanel />

        {/* Right Side: Interactive Form */}
        <section className="mx-auto w-full max-w-md animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="rounded-3xl border bg-white p-6 sm:p-9 shadow-sm">
            {/* Header */}
            <div className="mb-8 text-center space-y-3">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 shadow-inner">
                <GraduationCap className="h-8 w-8 text-primary" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                Student sign-in
              </h2>
              <p className="text-sm text-muted-foreground font-medium">
                Sign in with your Student ID to continue
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label
                  htmlFor="loginId"
                  className="text-sm font-semibold text-foreground"
                >
                  Student ID
                </label>
                <Input
                  id="loginId"
                  type="text"
                  value={loginId}
                  onChange={(e) => {
                    setLoginId(e.target.value);
                    setCode('');
                  }}
                  placeholder="Enter your student ID"
                  required
                  autoComplete="username"
                  autoFocus
                  disabled={isDisabled}
                  className="h-12 rounded-xl transition-all bg-background focus-visible:ring-2 focus-visible:ring-primary/50"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="text-sm font-semibold text-foreground"
                  >
                    Password
                  </label>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    autoComplete="current-password"
                    disabled={isDisabled}
                    className="h-12 rounded-xl pr-12 transition-all bg-background focus-visible:ring-2 focus-visible:ring-primary/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? 'Hide password' : 'Show password'
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-md transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {temporary && (
                <div className="space-y-2">
                  <label htmlFor="activation" className="text-sm font-semibold">
                    {usePin ? 'First-login PIN' : 'First-login code'}
                  </label>
                  <Input
                    id="activation"
                    value={code}
                    onChange={(e) =>
                      setCode(
                        usePin
                          ? e.target.value.replace(/\D/g, '').slice(0, 4)
                          : e.target.value
                      )
                    }
                    type={usePin ? 'password' : 'text'}
                    disabled={isDisabled}
                    inputMode={usePin ? 'numeric' : 'text'}
                    aria-describedby="pin-hint"
                    className={
                      usePin
                        ? 'h-12 rounded-xl font-mono text-xl tracking-[0.4em]'
                        : ''
                    }
                    autoComplete="one-time-code"
                    autoCapitalize="none"
                    required
                    maxLength={usePin ? 4 : 24}
                  />
                  <p
                    id="pin-hint"
                    className="text-xs leading-5 text-muted-foreground"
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
                  className="flex items-start gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive animate-in fade-in slide-in-from-top-1"
                >
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span className="font-medium">{error}</span>
                </div>
              )}

              {/* Submit Button */}
              <Button
                type="submit"
                disabled={isDisabled}
                className="h-12 w-full rounded-xl gap-2 font-semibold text-base shadow-md transition-all hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
              >
                {isDisabled ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Signing In...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-5 w-5" />
                    Sign in
                  </>
                )}
              </Button>
            </form>

            {/* Info Badge */}
            <div className="mt-8 rounded-xl bg-blue-50/50 p-4 border border-blue-100/50 flex gap-3 items-start">
              <Info className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
              <div className="text-sm text-blue-900/80">
                <span className="font-semibold text-blue-900">
                  First time here?
                </span>{' '}
                Please use credentials shared by academy admin on your
                registered phone or email.
              </div>
            </div>

            <InstallApp />
            {/* Footer Links */}
            <div className="mt-8 text-center">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
              >
                <ArrowLeft className="h-4 w-4" /> Academy website
              </Link>
            </div>

            <div className="mt-8 border-t border-border/50 pt-6 text-center">
              <p className="text-xs text-muted-foreground font-medium">
                Powered by{' '}
                <a
                  href="https://ellowdigital.space"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-foreground hover:text-primary transition-colors underline underline-offset-4"
                >
                  EllowDigital
                </a>
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

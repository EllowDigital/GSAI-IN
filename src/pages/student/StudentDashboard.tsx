import { QueryActivity } from '@/components/common/QueryActivity';
import {
  useDeviceNotifications,
  DevicePreferences,
} from '@/components/common/DevicePreferences';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { tabs } from './navigation';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Award, IndianRupee, LogOut, RefreshCw, UserRound } from 'lucide-react';
import { ProgressOrbit, TrainingPulse } from '@/components/student/StudentArt';
import { useStudentAuth } from './StudentAuthContext';
import { studentSupabase } from '@/services/supabase/studentClient';
import { toast } from '@/hooks/useToast';
import Seo from '@/components/seo/Seo';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AcademyUpdates from '@/components/student/AcademyUpdates';
import StudentBatchTimings from '@/components/student/StudentBatchTimings';
import StudentAnnouncements from '@/components/student/StudentAnnouncements';
import StudentBeltExamNotifications from '@/components/student/StudentBeltExamNotifications';

const Competitions = lazy(
  () => import('@/components/student/StudentCompetitions')
);
const Events = lazy(() => import('@/components/student/StudentEventsView'));
const Progress = lazy(
  () => import('@/components/student/StudentProgressionTracker')
);
const Fees = lazy(() => import('@/components/student/StudentFeeHistory'));
const Profile = lazy(() => import('@/components/student/StudentProfileCard'));
const Password = lazy(
  () => import('@/components/student/ChangePasswordDialog')
);

const refreshKeys: Record<string, string[]> = {
  announcements: ['student-announcements'],
  blogs: ['student-feed', 'blogs'],
  news: ['student-feed', 'news'],
  gallery_images: ['student-feed', 'gallery'],
  events: ['student-events'],
  competitions: ['student-competitions'],
  competition_registrations: ['my-registrations'],
  competition_certificates: ['my-certificates'],
  fees: ['student-fees'],
  student_programs: ['student-enrolled-programs'],
  promotion_history: ['student-promotions'],
  student_discipline_progress: ['student-level-progress'],
  disciplines: ['disciplines'],
};

function useStudentUpdates(studentId?: string) {
  const client = useQueryClient();
  useEffect(() => {
    if (!studentId) return;
    const keys = {
      ...refreshKeys,
      students: ['student-profile'],
      student_progress: ['student-all-progress'],
      student_portal_accounts: ['student-account'],
    };
    const channel = studentSupabase.channel('student-dashboard-' + studentId);
    const queued = new Set<string>();
    let timer: ReturnType<typeof setTimeout>;
    for (const [table] of Object.entries(keys)) {
      channel.on(
        'postgres_changes',
        { event: '*', schema: 'public', table },
        () => {
          queued.add(table);
          clearTimeout(timer);
          timer = setTimeout(() => {
            for (const changed of queued) {
              void client.invalidateQueries({
                queryKey: keys[changed as keyof typeof keys],
              });
              if (changed === 'students') {
                void client.invalidateQueries({
                  queryKey: ['student-account'],
                });
                void client.invalidateQueries({ queryKey: ['student-record'] });
              }
              if (changed === 'student_progress')
                void client.invalidateQueries({ queryKey: ['student-belt'] });
            }
            queued.clear();
          }, 300);
        }
      );
    }
    // When realtime is unavailable, refresh only stale, visible dashboard queries.
    let connected = false;
    let disposed = false;
    const catchUp = () => {
      if (!disposed && navigator.onLine && !document.hidden)
        void client.refetchQueries(
          {
            type: 'active',
            stale: true,
            predicate: (q) =>
              q.queryKey[0] !== 'device-notifications' &&
              q.queryKey[0] !== 'belt-exam-notifications',
          },
          { cancelRefetch: false }
        );
    };
    channel.subscribe((status) => {
      connected = status === 'SUBSCRIBED';
      if (connected) catchUp();
    });
    const fallback = setInterval(() => {
      if (!connected) catchUp();
    }, 120000);
    return () => {
      disposed = true;
      clearInterval(fallback);
      clearTimeout(timer);
      void studentSupabase.removeChannel(channel);
    };
  }, [client, studentId]);
}

export default function StudentDashboard() {
  const { profile, signOut } = useStudentAuth();
  const [params, setParams] = useSearchParams();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const active =
    tabs.find(([key]) => key === params.get('tab'))?.[0] ?? 'updates';
  useStudentUpdates(profile?.studentId);
  useDeviceNotifications('student', !!profile);
  useEffect(() => {
    if (!params.has('tab')) return;
    const sections = document.getElementById('student-sections');
    if (
      sections &&
      (sections.getBoundingClientRect().top < 0 ||
        sections.getBoundingClientRect().top > window.innerHeight / 2)
    )
      sections.scrollIntoView?.({ block: 'start', behavior: 'instant' });
  }, [params]);
  if (!profile) return <Navigate to="/student/login" replace />;
  const studentId = profile.studentId;

  async function refresh() {
    if (busy) return;
    if (!navigator.onLine) {
      toast.error('Reconnect to refresh your dashboard.');
      return;
    }
    setBusy(true);
    try {
      await client.invalidateQueries(
        {
          refetchType: 'active',
          predicate: (q) => q.queryKey[0] !== 'device-notifications',
        },
        { throwOnError: true }
      );
      toast.success('Dashboard refreshed');
    } catch {
      toast.error('Some updates could not be loaded. Try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="student-workspace min-h-dvh">
      <Seo
        title={
          (tabs.find(([key]) => key === active)?.[1] ?? 'Updates') +
          ' | Student portal'
        }
        noIndex
      />
      <a
        href="#student-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-4"
      >
        Skip to student content
      </a>
      <header className="relative">
        <QueryActivity />
        <div className="mx-auto flex min-h-16 max-w-6xl items-center gap-2 px-4 sm:px-6">
          <img
            src="/assets/images/logo.webp"
            alt="Ghatak Sports Academy India"
            width="40"
            height="40"
            className="size-10 rounded-lg bg-white object-contain p-0.5"
          />
          <div className="mr-auto min-w-0">
            <p className="font-bold tracking-tight">Student portal</p>
            <p className="hidden text-xs text-muted-foreground sm:block">
              Ghatak Sports Academy India
            </p>
          </div>
          <Button
            className="min-h-11 px-3"
            variant="ghost"
            onClick={refresh}
            disabled={busy}
            aria-label="Refresh dashboard"
          >
            <RefreshCw className={busy ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          <Button
            className="min-h-11 px-3"
            variant="outline"
            onClick={signOut}
            aria-label="Sign out"
          >
            <LogOut />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
      </header>
      <main
        id="student-content"
        tabIndex={-1}
        className="mx-auto max-w-6xl space-y-5 px-4 pb-12 pt-5 sm:px-6 sm:pt-7"
      >
        <section className="student-panel p-5 pb-12 sm:p-8 sm:pb-14">
          <ProgressOrbit className="absolute -right-12 -top-12 z-0 w-44 opacity-60 sm:-right-6 sm:-top-6 sm:w-56" />
          <TrainingPulse className="absolute inset-x-0 bottom-2 z-0 h-8 w-full opacity-80" />
          <p className="student-eyebrow">
            {new Intl.DateTimeFormat('en-IN', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
              timeZone: 'Asia/Kolkata',
            }).format(new Date())}
          </p>
          <div className="mt-4 flex min-w-0 items-center gap-3 sm:gap-4">
            <span className="student-avatar" aria-hidden="true">
              {profile.studentName
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0])
                .join('')
                .toUpperCase()}
            </span>
            <div className="min-w-0">
              <h1 className="student-display text-[clamp(1.5rem,6vw,2.5rem)]">
                Welcome, {profile.studentName}
              </h1>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                {profile.program}
                <span
                  className="student-chip font-mono"
                  aria-label="Student ID"
                >
                  {profile.loginId}
                </span>
              </p>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">
            {(
              [
                ['profile', 'My profile', UserRound],
                ['progression', 'My progress', Award],
                ['fees', 'My fees', IndianRupee],
              ] as const
            ).map(([tab, label, Icon]) => (
              <button
                key={tab}
                type="button"
                onClick={() => setParams({ tab })}
                className="inline-flex min-h-11 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-border bg-background/60 px-2 py-2 text-xs font-medium transition-colors hover:border-primary/60 sm:flex-row sm:gap-2 sm:px-4 sm:text-sm"
              >
                <Icon size={17} className="text-primary" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </section>
        <StudentBatchTimings studentId={studentId} />
        <Tabs
          value={active}
          onValueChange={(tab) => setParams({ tab })}
          id="student-sections"
          className="min-w-0 space-y-5"
        >
          <TabsList
            aria-label="Student sections"
            className="student-tabs grid h-auto w-full grid-cols-3 gap-1 rounded-2xl p-1.5 md:grid-cols-6"
          >
            {tabs.map(([key, title, Icon]) => (
              <TabsTrigger
                key={key}
                value={key}
                className="min-h-12 min-w-0 flex-col gap-1 rounded-xl px-0.5 py-2 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-none sm:text-sm lg:flex-row lg:gap-2"
              >
                <Icon className="size-4" />
                {title}
              </TabsTrigger>
            ))}
          </TabsList>
          <Suspense
            fallback={
              <p
                role="status"
                className="rounded-xl border bg-card p-6 text-sm text-muted-foreground"
              >
                Loading section…
              </p>
            }
          >
            <TabsContent value="updates" className="space-y-5">
              <StudentBeltExamNotifications studentId={studentId} />
              <StudentAnnouncements />
              <AcademyUpdates />
            </TabsContent>
            <TabsContent value="competitions">
              <Competitions studentId={studentId} />
            </TabsContent>
            <TabsContent value="events">
              <Events />
            </TabsContent>
            <TabsContent value="progression">
              <Progress />
            </TabsContent>
            <TabsContent value="fees">
              <Fees />
            </TabsContent>
            <TabsContent value="profile" className="space-y-4">
              <Profile />
              <DevicePreferences scope="student" />
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
                <h2 className="font-semibold">Account security</h2>
                <Password />
              </div>
            </TabsContent>
          </Suspense>
        </Tabs>
      </main>
      <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 border-t px-6 py-6 text-xs text-muted-foreground">
        <Link to="/" className="hover:underline">
          Academy website
        </Link>
        <a
          href="https://ellowdigital.space"
          target="_blank"
          rel="noopener noreferrer"
        >
          Powered by EllowDigital
        </a>
      </footer>
    </div>
  );
}

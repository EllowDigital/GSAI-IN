import { QueryActivity } from '@/components/common/QueryActivity';
import {
  useDeviceNotifications,
  DevicePreferences,
} from '@/components/common/DevicePreferences';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import {
  Award,
  CalendarDays,
  IndianRupee,
  LogOut,
  Newspaper,
  RefreshCw,
  Trophy,
  UserRound,
} from 'lucide-react';
import { useStudentAuth } from './StudentAuthContext';
import { studentSupabase } from '@/services/supabase/studentClient';
import { toast } from '@/hooks/useToast';
import Seo from '@/components/seo/Seo';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AcademyUpdates from '@/components/student/AcademyUpdates';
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

const tabs = [
  ['updates', 'Updates', Newspaper],
  ['events', 'Events', CalendarDays],
  ['competitions', 'Competitions', Trophy],
  ['progression', 'Progress', Award],
  ['fees', 'Fees', IndianRupee],
  ['profile', 'Profile', UserRound],
] as const;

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
    <div className="student-workspace min-h-dvh bg-slate-50 text-slate-950">
      <Seo
        title={
          (tabs.find(([key]) => key === active)?.[1] ?? 'Updates') +
          ' | Student portal | GSAI'
        }
        description="Your academy updates, events and training history."
        canonical="/student/dashboard"
        noIndex
        noFollow
      />
      <a
        href="#student-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-4"
      >
        Skip to student content
      </a>
      <header className="relative border-b bg-white">
        <QueryActivity />
        <div className="mx-auto flex min-h-16 max-w-6xl items-center gap-2 px-4 sm:px-6">
          <img
            src="/assets/images/logo.webp"
            alt="GSAI"
            width="40"
            height="40"
            className="size-10 object-contain"
          />
          <div className="mr-auto min-w-0">
            <p className="font-bold tracking-tight">Student portal</p>
            <p className="hidden text-xs text-slate-500 sm:block">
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
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-900 p-5 text-white sm:p-7">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-300">
              {new Intl.DateTimeFormat('en-IN', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                timeZone: 'Asia/Kolkata',
              }).format(new Date())}
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              Welcome, {profile.studentName}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              {profile.program}{' '}
              <span
                className="ml-1 inline-block rounded-md border border-white/20 px-2 py-0.5 font-mono text-xs text-white"
                aria-label="Student ID"
              >
                {profile.loginId}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => setParams({ tab: 'profile' })}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 text-sm font-medium hover:bg-white/20"
          >
            <UserRound size={17} /> My profile
          </button>
        </section>
        <Tabs
          value={active}
          onValueChange={(tab) => {
            setParams({ tab });
            const sections = document.getElementById('student-sections');
            if (sections && sections.getBoundingClientRect().top < 0)
              sections.scrollIntoView({ block: 'start', behavior: 'instant' });
          }}
          id="student-sections"
          className="min-w-0 space-y-5"
        >
          <TabsList
            aria-label="Student sections"
            className="student-tabs grid h-auto w-full grid-cols-3 gap-1 rounded-2xl border bg-white p-1.5 shadow-sm md:grid-cols-6"
          >
            {tabs.map(([key, title, Icon]) => (
              <TabsTrigger
                key={key}
                value={key}
                className="min-h-12 min-w-0 flex-col gap-1 rounded-xl px-0.5 py-2 text-[11px] text-slate-600 transition-colors hover:bg-slate-50 data-[state=active]:bg-teal-700 data-[state=active]:text-white sm:text-sm lg:flex-row lg:gap-2"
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
                className="rounded-xl border bg-white p-6 text-sm"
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
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
                <h2 className="font-semibold">Account security</h2>
                <Password />
              </div>
            </TabsContent>
          </Suspense>
        </Tabs>
      </main>
      <footer className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 border-t px-6 py-6 text-xs text-slate-500">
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

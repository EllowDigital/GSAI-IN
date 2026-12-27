import { useChartPeriod, chartPeriods } from '@/hooks/useCmsSettings';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow, format } from 'date-fns';
import {
  ArrowUpRight,
  ChevronRight,
  Users,
  UserRoundPlus,
  IndianRupee,
  CirclePercent,
  UserPlus,
  BookOpenText,
  CalendarDays,
  Images,
  Newspaper,
  Megaphone,
  Plus,
  Wallet,
  CreditCard,
  CalendarPlus,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import RefreshButton from '@/components/admin/RefreshButton';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAdminCounts } from '@/hooks/useAdminCounts';
import {
  fetchSummary,
  fetchActivity,
  fetchContentCounts,
  summarize,
  money,
} from '@/services/supabase/dashboard';

const dashboard = '/admin/dashboard/';
const chartTicks = new Intl.NumberFormat('en-IN', {
  notation: 'compact',
  maximumFractionDigits: 1,
});
const shortcuts = [
  { label: 'Record fees', icon: CreditCard, link: 'fees' },
  {
    label: 'New announcement',
    icon: Megaphone,
    link: 'announcements?action=create',
  },
  { label: 'Schedule event', icon: CalendarPlus, link: 'events?action=create' },
  { label: 'Upload photos', icon: Images, link: 'gallery?action=create' },
  { label: 'Post news', icon: Newspaper, link: 'news?action=create' },
];
const contentItems = [
  { key: 'blogs', label: 'Blog posts', icon: BookOpenText },
  { key: 'news', label: 'News articles', icon: Newspaper },
  { key: 'events', label: 'Events', icon: CalendarDays },
  { key: 'gallery', label: 'Gallery photos', icon: Images },
  { key: 'announcements', label: 'Active announcements', icon: Megaphone },
] as const;
const activityIcons = {
  students: UserRoundPlus,
  enrollments: UserPlus,
  fees: Wallet,
};

function Retry({ retry, message }: { retry: () => void; message: string }) {
  return (
    <div
      className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm text-muted-foreground"
      role="alert"
    >
      {message}
      <Button size="sm" variant="outline" onClick={retry}>
        Try again
      </Button>
    </div>
  );
}

function Activity() {
  const { data, refetch, isError } = useQuery({
    queryKey: ['dashboard-analytics', 'activity'],
    queryFn: ({ signal }) => fetchActivity(signal),
    staleTime: 30_000,
  });
  return (
    <section className="admin-panel overflow-hidden">
      <h2 className="border-b px-4 py-4 font-semibold sm:px-5">
        Recent activity
      </h2>
      {isError && (
        <Retry
          message="Couldn’t refresh activity."
          retry={() => void refetch()}
        />
      )}
      {!data && !isError && <Skeleton className="m-4 h-44" />}
      {data?.length === 0 && (
        <p className="p-5 text-sm text-muted-foreground">
          New students, applications and payments will appear here.
        </p>
      )}
      <ul className="divide-y divide-border/70">
        {data?.map((item) => {
          const Icon = activityIcons[item.section];
          return (
            <li key={item.id}>
              <Link
                to={dashboard + item.section}
                className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 sm:px-5"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {item.title}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {item.detail}
                  </span>
                </span>
                <time
                  className="max-w-[34%] text-right text-xs text-muted-foreground"
                  dateTime={item.time}
                  title={new Date(item.time).toLocaleString()}
                >
                  {formatDistanceToNow(new Date(item.time), {
                    addSuffix: true,
                  })}
                </time>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ContentCounts() {
  const { data, isError, refetch } = useQuery({
    queryKey: ['dashboard-analytics', 'content'],
    queryFn: ({ signal }) => fetchContentCounts(signal),
    staleTime: 120_000,
  });
  return (
    <section className="admin-panel overflow-hidden">
      <h2 className="border-b px-4 py-4 font-semibold sm:px-5">
        Website content
      </h2>
      {isError && (
        <Retry
          message="Couldn’t refresh content."
          retry={() => void refetch()}
        />
      )}
      {contentItems.map(({ key, icon: Icon, label }) => (
        <Link
          key={key}
          to={dashboard + key}
          className="flex min-h-12 items-center gap-3 px-4 py-2 text-sm hover:bg-slate-50 sm:px-5"
        >
          <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
          {label}
          <span className="ml-auto font-semibold">
            {data ? (
              (data[key] ?? '—')
            ) : isError ? (
              '—'
            ) : (
              <Skeleton className="h-4 w-9" />
            )}
          </span>
          <ChevronRight className="h-4 w-4 text-slate-400" />
        </Link>
      ))}
    </section>
  );
}

function Charts({ summary }: { summary: ReturnType<typeof summarize> }) {
  const { data: defaultMonths = 6 } = useChartPeriod();
  const [selectedMonths, setMonths] = useState<number>();
  const months = selectedMonths ?? defaultMonths;
  const series = summary.series.slice(-months);
  const periodTotal = series.reduce((sum, row) => sum + row.received, 0);
  return (
    <div className="admin-overview-grid">
      <section className="admin-panel p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="font-semibold">Fee collections</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {money(periodTotal)} over {months} months
            </p>
          </div>
          <select
            aria-label="Chart period"
            value={months}
            onChange={(event) => setMonths(Number(event.target.value))}
            className="h-10 rounded-lg border bg-card px-2 text-sm font-medium"
          >
            {chartPeriods.map((count) => (
              <option key={count} value={count}>
                {count} months
              </option>
            ))}
          </select>
        </div>
        <div className="mt-5 h-52 w-full min-w-0 sm:h-60" aria-hidden>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <AreaChart
              data={series}
              margin={{ top: 8, right: 12, left: 0, bottom: 2 }}
            >
              <defs>
                <linearGradient id="admin-fees" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke="#e3e9f1"
                strokeDasharray="4 4"
              />
              <XAxis
                dataKey="month"
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                fontSize={11}
                stroke="#58667d"
                minTickGap={8}
              />
              <YAxis
                tickFormatter={(value) => '₹' + chartTicks.format(value)}
                tickLine={false}
                axisLine={false}
                width={54}
                fontSize={11}
                stroke="#58667d"
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 10,
                  border: '1px solid #e2e8f0',
                  fontSize: 13,
                }}
                formatter={(value: number) => [money(value), 'Collected']}
              />
              <Area
                type="monotone"
                dataKey="received"
                stroke="#2563eb"
                strokeWidth={2.5}
                fill="url(#admin-fees)"
                dot={{ r: 3, fill: 'white', strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <ul className="sr-only">
          {series.map((row) => (
            <li key={row.label}>
              {row.label} {money(row.received)}
            </li>
          ))}
        </ul>
      </section>
      <section className="admin-panel p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold">Students by program</h2>
          <Link
            to={dashboard + 'students'}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-primary hover:bg-accent"
            aria-label="Open student directory"
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
        {summary.programs.length === 0 && (
          <p className="mt-4 text-sm text-muted-foreground">
            Program totals appear when you add students.
          </p>
        )}
        <ul className="mt-3 max-h-64 space-y-4 overflow-y-auto pr-1">
          {summary.programs.map(({ name, count }, index) => {
            const share = (count / summary.students) * 100;
            const colors = [
              '#2563eb',
              '#0d9488',
              '#8b5cf6',
              '#e58a17',
              '#e15977',
            ];
            return (
              <li key={name}>
                <div className="mb-2 flex justify-between gap-3 text-sm">
                  <span className="min-w-0 break-words font-medium">
                    {name}
                  </span>
                  <span className="shrink-0 font-semibold">
                    {count}{' '}
                    <span className="ml-1 text-xs font-normal text-muted-foreground">
                      {Math.round(share)}%
                    </span>
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: share + '%',
                      backgroundColor: colors[index % colors.length],
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

export default function DashboardHome() {
  const client = useQueryClient();
  const counts = useAdminCounts();
  const summary = useQuery({
    queryKey: ['dashboard-analytics', 'summary'],
    queryFn: ({ signal }) => fetchSummary(signal),
    select: summarize,
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });
  const data = summary.data;
  const refresh = async () => {
    await Promise.all(
      [
        ['dashboard-analytics'],
        ['admin-notification-counts'],
        ['academy-settings', 'cms_chart_months'],
      ].map((queryKey) =>
        client.invalidateQueries({ queryKey }, { throwOnError: true })
      )
    );
  };
  const cards = [
    {
      label: 'Total students',
      value: data?.students,
      icon: Users,
      tone: 'bg-blue-50 text-blue-700',
      hint: data && data.programs.length + ' program groups',
      link: 'students',
    },
    {
      label: 'Fees this month',
      value: data && money(data.current.received),
      icon: IndianRupee,
      tone: 'bg-emerald-50 text-emerald-700',
      hint: data && money(data.total) + ' all time',
      link: 'fees',
    },
    {
      label: 'Collection rate',
      value:
        data &&
        (data.collectionRate === null ? '—' : data.collectionRate + '%'),
      icon: CirclePercent,
      tone: 'bg-violet-50 text-violet-700',
      hint:
        data &&
        (data.current.due > 0
          ? money(data.current.due) + ' billed this month'
          : 'Nothing billed this month'),
      link: 'fees?tab=stats',
    },
    {
      label: 'Pending applications',
      value: counts.data?.pendingEnrollments,
      icon: UserPlus,
      tone: 'bg-amber-50 text-amber-700',
      hint: 'Review enrollments',
      link: 'enrollments?status=pending',
    },
  ];
  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Academy overview"
        description={
          <span>
            {format(new Date(), 'EEEE, d MMMM yyyy')}
            {summary.dataUpdatedAt > 0 && (
              <span className="ml-2 inline-block text-xs">
                Updated {format(summary.dataUpdatedAt, 'h:mm a')}
              </span>
            )}
          </span>
        }
        actions={
          <>
            <RefreshButton
              onRefresh={refresh}
              isLoading={summary.isFetching}
              showText={false}
            />
            <Button asChild>
              <Link to={dashboard + 'students?action=create'}>
                <Plus />
                Add student
              </Link>
            </Button>
          </>
        }
      />
      {(summary.isError || counts.isError) && (
        <div className="admin-panel">
          <Retry
            message="Some totals couldn’t be refreshed."
            retry={() => void refresh().catch(() => {})}
          />
        </div>
      )}
      <div className="admin-overview-stats">
        {cards.map(({ label, value, icon: Icon, tone, hint, link }) => (
          <Link
            key={label}
            to={dashboard + link}
            className="admin-panel group block p-3 transition-colors hover:bg-blue-50/50 sm:p-4 xl:p-5"
          >
            <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-muted-foreground">
              <span
                className={
                  'grid h-8 w-8 shrink-0 place-items-center rounded-lg ' + tone
                }
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              {label}
            </div>
            <div className="mt-3 break-words text-[clamp(1.2rem,2.2vw,1.75rem)] font-bold leading-tight tracking-tight">
              {value ??
                (summary.isError || counts.isError ? (
                  '—'
                ) : (
                  <Skeleton className="h-8 w-20" />
                ))}
            </div>
            <div className="mt-1 min-h-4 text-xs text-muted-foreground">
              {hint}
            </div>
          </Link>
        ))}
      </div>
      <nav aria-label="Quick actions" className="admin-overview-actions">
        {shortcuts.map(({ link, icon: Icon, label }) => (
          <Link
            key={link}
            to={dashboard + link}
            className="flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-xl border bg-white px-2 py-2 text-center text-[13px] font-medium hover:border-primary/30 hover:text-primary"
          >
            <Icon className="h-4 w-4 shrink-0 text-primary" />
            {label}
          </Link>
        ))}
      </nav>
      {data ? (
        <Charts summary={data} />
      ) : (
        summary.isLoading && (
          <div
            className="admin-overview-grid"
            role="status"
            aria-label="Loading academy totals"
          >
            <Skeleton className="h-72 rounded-xl bg-slate-200" />
            <Skeleton className="h-72 rounded-xl bg-slate-200" />
          </div>
        )
      )}
      <div className="admin-overview-grid items-start">
        <Activity />
        <ContentCounts />
      </div>
    </div>
  );
}

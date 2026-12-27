import { DevicePreferences } from '@/components/common/DevicePreferences';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  ChartNoAxesCombined,
  ShieldCheck,
  History,
} from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import ClearDeliveryLogs from '@/components/admin/ClearDeliveryLogs';
import FeeSettingsCard from '@/components/admin/FeeSettingsCard';
import RefreshButton from '@/components/admin/RefreshButton';
import {
  chartPeriods,
  useChartPeriod,
  useSaveChartPeriod,
} from '@/hooks/useCmsSettings';
import { fetchLogCounts } from '@/services/supabase/cms';

function DashboardSettings() {
  const period = useChartPeriod();
  const save = useSaveChartPeriod();
  return (
    <section className="admin-panel p-4 sm:p-5">
      <h2 className="flex items-center gap-2 font-semibold">
        <ChartNoAxesCombined className="size-5 text-primary" /> Dashboard
      </h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Choose the default fee chart period for all administrators.
      </p>
      {period.isError ? (
        <div
          role="alert"
          className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm"
        >
          Couldn’t load the chart period.
          <RefreshButton
            onRefresh={async () => {
              await period.refetch({ throwOnError: true });
            }}
          />
        </div>
      ) : (
        <div
          role="group"
          aria-label="Default chart period"
          className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-muted p-1"
        >
          {chartPeriods.map((months) => (
            <button
              key={months}
              type="button"
              className="min-h-11 rounded-lg text-sm font-medium hover:text-primary aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-sm disabled:cursor-wait"
              aria-pressed={period.data === months}
              disabled={period.isPending || save.isPending}
              onClick={() => {
                if (period.data !== months) save.mutate(months);
              }}
            >
              {months} months
            </button>
          ))}
        </div>
      )}
      <p role="status" className="mt-2 text-xs text-muted-foreground">
        {save.isPending
          ? 'Saving…'
          : save.isError
            ? 'Couldn’t save. Select the period to retry.'
            : period.isPending
              ? 'Loading…'
              : period.data
                ? 'Current default is ' + period.data + ' months.'
                : ''}
      </p>
    </section>
  );
}

function LogSettings() {
  const logs = useQuery({
    queryKey: ['cms-log-counts'],
    queryFn: ({ signal }) => fetchLogCounts(signal),
    staleTime: 0,
  });
  const items = [
    ['Announcements', logs.data?.announcements],
    ['Push notifications', logs.data?.push],
    ['Activity', logs.data?.activity],
  ] as const;
  return (
    <section className="admin-panel space-y-4 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold">
          <History className="size-5 text-primary" /> Application logs
        </h2>
        <RefreshButton
          showText={false}
          isLoading={logs.isFetching}
          onRefresh={async () => {
            await logs.refetch({ throwOnError: true });
          }}
        />
      </div>
      {logs.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Couldn’t load log counts. Refresh to try again.
        </p>
      ) : (
        <dl className="grid gap-2 sm:grid-cols-3">
          {items.map(([name, count]) => (
            <div
              key={name}
              className="flex items-center justify-between gap-2 rounded-lg bg-muted/60 px-4 py-3 sm:block"
            >
              <dt className="text-sm text-muted-foreground">{name}</dt>
              <dd className="text-xl font-semibold">
                {count?.toLocaleString('en-IN') ?? '…'}
              </dd>
            </div>
          ))}
        </dl>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <p className="max-w-xl text-sm text-muted-foreground">
          Clearing logs permanently removes activity and delivery history for
          both portals. Security audits and academy records are kept.
        </p>
        <ClearDeliveryLogs
          scope="all"
          disabled={
            logs.isFetching ||
            logs.isError ||
            !items.some(([, count]) => count > 0)
          }
        />
      </div>
    </section>
  );
}

export default function Settings() {
  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Settings"
        description="Manage academy defaults, website access and application logs."
      />
      <div className="admin-overview-grid">
        <DashboardSettings />
        <section className="admin-panel flex flex-col items-start gap-3 p-4 sm:p-5">
          <h2 className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="size-5 text-primary" /> Student CMS access
          </h2>
          <p className="text-sm text-muted-foreground">
            Give selected students access to a separate website editor portal.
            Fees, enrollment and student administration stay private.
          </p>
          <Link
            className="mt-auto inline-flex min-h-10 items-center gap-2 rounded-lg bg-accent px-3 text-sm font-semibold text-accent-foreground hover:underline"
            to="/admin/dashboard/managers"
          >
            Manage access and roles <ArrowUpRight className="size-4" />
          </Link>
        </section>
      </div>
      <DevicePreferences scope="admin" />
      <FeeSettingsCard />
      <LogSettings />
    </div>
  );
}

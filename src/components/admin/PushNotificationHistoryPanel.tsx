import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { BellOff, Loader2, X } from 'lucide-react';
import ClearDeliveryLogs from './ClearDeliveryLogs';
import { DeliveryLogList } from './DeliveryLogList';
import RefreshButton from './RefreshButton';
import { deliveryClient, deliveryQueryKey } from './deliveryLogs';
import { deliveryDateRange } from './deliveryDateRange';

type Props = {
  title?: string;
  cleanupLoading?: boolean;
  onCleanup?: () => void;
};

const historyLimit = 50;

export default function PushNotificationHistoryPanel({
  title,
  cleanupLoading = false,
  onCleanup,
}: Props) {
  const [scopeFilter, setScopeFilter] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const filtered = Boolean(fromDate || toDate || scopeFilter !== 'all');
  const range = deliveryDateRange(fromDate, toDate);

  const {
    data: logs = [],
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: [...deliveryQueryKey('push'), scopeFilter, range],
    enabled: !!range,
    queryFn: async ({ signal }) => {
      if (!range) return [];
      let query = deliveryClient
        .from('push_notification_delivery_logs')
        .select(
          'id, portal_scope, title, body, total_targets, sent_count, failed_count, created_at'
        )
        .order('created_at', { ascending: false })
        .limit(historyLimit);
      if (scopeFilter !== 'all') query = query.eq('portal_scope', scopeFilter);
      if (range.start) query = query.gte('created_at', range.start);
      if (range.before) query = query.lt('created_at', range.before);
      const { data, error } = await query.abortSignal(signal);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 30_000,
  });

  const totals = logs.reduce(
    (acc, log) => {
      acc.sent += log.sent_count;
      acc.failed += log.failed_count;
      acc.targets += log.total_targets;
      return acc;
    },
    { sent: 0, failed: 0, targets: 0 }
  );

  return (
    <section className="admin-panel overflow-hidden">
      <div className="space-y-4 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">
              {title || 'Push notification history'}
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Latest {historyLimit} deliveries matching your filters
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {range && (
              <RefreshButton
                isLoading={isFetching}
                showText={false}
                onRefresh={async () => {
                  await refetch({ throwOnError: true });
                }}
              />
            )}
            <ClearDeliveryLogs
              scope="push"
              disabled={!range || isError || !logs.length}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-[1_1_10rem] space-y-1">
            <label htmlFor="log-portal" className="block text-sm font-medium">
              Portal
            </label>
            <Select value={scopeFilter} onValueChange={setScopeFilter}>
              <SelectTrigger id="log-portal" className="h-11">
                <SelectValue placeholder="Portal" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All portals</SelectItem>
                <SelectItem value="student">Student</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <label className="min-w-0 flex-[1_1_11rem] space-y-1 text-sm font-medium">
            <span>From date</span>
            <Input
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(e) => setFromDate(e.target.value)}
              aria-invalid={!range}
            />
          </label>
          <label className="min-w-0 flex-[1_1_11rem] space-y-1 text-sm font-medium">
            <span>To date</span>
            <Input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => setToDate(e.target.value)}
              aria-invalid={!range}
            />
          </label>
          {filtered && (
            <Button
              variant="ghost"
              className="h-11 text-primary"
              onClick={() => {
                setScopeFilter('all');
                setFromDate('');
                setToDate('');
              }}
            >
              <X /> Clear filters
            </Button>
          )}
        </div>

        {!range ? (
          <p role="alert" className="text-sm text-destructive">
            Choose a valid date range with the start on or before the end date.
          </p>
        ) : (
          !isError &&
          logs.length > 0 && (
            <dl
              className="flex flex-wrap gap-x-6 gap-y-2 text-sm"
              aria-label="Totals for displayed deliveries"
            >
              <div className="flex gap-2">
                <dt>Sent</dt>
                <dd className="font-semibold">{totals.sent}</dd>
              </div>
              <div className="flex gap-2">
                <dt>Failed</dt>
                <dd className="font-semibold text-destructive">
                  {totals.failed}
                </dd>
              </div>
              <div className="flex gap-2">
                <dt>Total targets</dt>
                <dd className="font-semibold">{totals.targets}</dd>
              </div>
            </dl>
          )
        )}
      </div>

      {range && (
        <DeliveryLogList
          logs={logs}
          loading={isLoading}
          failed={isError}
          filtered={filtered}
          retry={() => void refetch()}
        />
      )}

      {onCleanup && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/40 p-4">
          <p className="text-sm font-medium">Device subscriptions</p>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                disabled={cleanupLoading}
                className="h-auto min-h-10 whitespace-normal"
              >
                {cleanupLoading ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <BellOff />
                )}
                Deactivate stale subscriptions
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Deactivate stale subscriptions?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  Devices that have been inactive for 60 days or have at least
                  three failures will stop receiving push notifications.
                  Delivery logs will stay unchanged.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={onCleanup}
                >
                  Deactivate subscriptions
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}
    </section>
  );
}

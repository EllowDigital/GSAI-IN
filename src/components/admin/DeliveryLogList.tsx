import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { Tables } from '@/integrations/supabase/types';

type LogRow =
  | Pick<
      Tables<'announcement_delivery_logs'>,
      | 'id'
      | 'created_at'
      | 'sent_count'
      | 'failed_count'
      | 'announcement_title'
      | 'total_recipients'
      | 'triggered_by'
    >
  | Pick<
      Tables<'push_notification_delivery_logs'>,
      | 'id'
      | 'created_at'
      | 'sent_count'
      | 'failed_count'
      | 'title'
      | 'body'
      | 'total_targets'
      | 'portal_scope'
    >;

type Props = {
  logs: LogRow[];
  loading: boolean;
  failed: boolean;
  retry: () => void;
  filtered?: boolean;
};

const timestamp = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function DeliveryLogList({
  logs,
  loading,
  failed,
  retry,
  filtered,
}: Props) {
  if (loading)
    return (
      <div role="status" className="divide-y border-t">
        <span className="sr-only">Loading delivery history…</span>
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="flex items-center gap-3 p-4">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-6 w-12" />
          </div>
        ))}
      </div>
    );

  if (failed)
    return (
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-t p-4 text-sm"
        role="alert"
      >
        Couldn’t load delivery history.
        <Button variant="outline" onClick={retry}>
          Try again
        </Button>
      </div>
    );

  if (!logs.length)
    return (
      <p className="border-t p-5 text-sm text-muted-foreground" role="status">
        {filtered
          ? 'No deliveries match your filters.'
          : 'No deliveries recorded yet.'}
      </p>
    );

  return (
    <table className="w-full table-fixed border-t text-left text-sm max-md:block">
      <thead className="bg-muted/60 text-muted-foreground max-md:sr-only">
        <tr>
          <th className="w-40 px-4 py-3 font-medium">When</th>
          <th className="px-3 font-medium">Message</th>
          <th className="w-28 px-3 font-medium">
            {'portal_scope' in logs[0] ? 'Portal' : 'Admin'}
          </th>
          {['Sent', 'Failed', 'Total'].map((label) => (
            <th key={label} className="w-[4.5rem] px-3 text-right font-medium">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y max-md:block">
        {logs.map((log) => {
          const push = 'portal_scope' in log;
          const counts = {
            Sent: log.sent_count,
            Failed: log.failed_count,
            Total: push ? log.total_targets : log.total_recipients,
          };
          return (
            <tr
              key={log.id}
              className="max-md:grid max-md:grid-cols-3 max-md:items-center max-md:gap-y-2 max-md:p-4"
            >
              <td className="col-span-2 text-xs text-muted-foreground md:px-4 md:py-3">
                <time dateTime={log.created_at}>
                  {timestamp.format(new Date(log.created_at))}
                </time>
              </td>
              <td className="col-span-3 min-w-0 [overflow-wrap:anywhere] max-md:row-start-2 md:p-3">
                <span className="font-medium">
                  {push ? log.title : log.announcement_title}
                </span>
                {push && (
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                    {log.body}
                  </p>
                )}
              </td>
              <td className="max-md:col-start-3 max-md:row-start-1 max-md:text-right md:px-3">
                {push ? (
                  <Badge variant="secondary" className="capitalize">
                    {log.portal_scope || 'mixed'}
                  </Badge>
                ) : (
                  <span
                    className="text-xs text-muted-foreground"
                    title={log.triggered_by || undefined}
                  >
                    <span className="sr-only">Admin </span>
                    {log.triggered_by
                      ? log.triggered_by.slice(0, 8) + '…'
                      : 'N/A'}
                  </span>
                )}
              </td>
              {Object.entries(counts).map(([label, value]) => (
                <td key={label} className="font-medium md:px-3 md:text-right">
                  <span className="mr-1 block text-xs text-muted-foreground md:hidden">
                    {label}
                  </span>
                  <span
                    className={
                      label === 'Failed' && value > 0 ? 'text-destructive' : ''
                    }
                  >
                    {value}
                  </span>
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

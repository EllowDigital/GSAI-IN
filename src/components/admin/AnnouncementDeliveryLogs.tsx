import { useQuery } from '@tanstack/react-query';
import ClearDeliveryLogs from './ClearDeliveryLogs';
import { DeliveryLogList } from './DeliveryLogList';
import RefreshButton from './RefreshButton';
import {
  deliveryClient,
  deliveryQueryKey,
  type AnnouncementLogType,
} from './deliveryLogs';

interface Props {
  typeFilter: AnnouncementLogType;
  title?: string;
}

const historyLimit = 20;

export default function AnnouncementDeliveryLogs({ typeFilter, title }: Props) {
  const {
    data: logs = [],
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: deliveryQueryKey(typeFilter),
    queryFn: async ({ signal }) => {
      const { data, error } = await deliveryClient
        .from('announcement_delivery_logs')
        .select(
          'id, announcement_title, sent_count, failed_count, total_recipients, triggered_by, created_at'
        )
        .eq('announcement_type', typeFilter)
        .order('created_at', { ascending: false })
        .limit(historyLimit)
        .abortSignal(signal);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 30_000,
  });

  return (
    <section className="admin-panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="text-base font-semibold">
            {title || 'Announcement delivery logs'}
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Latest {historyLimit} deliveries
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <RefreshButton
            isLoading={isFetching}
            showText={false}
            onRefresh={async () => {
              await refetch({ throwOnError: true });
            }}
          />
          {typeFilter !== 'batch' && (
            <ClearDeliveryLogs
              scope={typeFilter}
              disabled={!logs.length || isError}
            />
          )}
        </div>
      </div>
      <DeliveryLogList
        logs={logs}
        loading={isLoading}
        failed={isError}
        retry={() => void refetch()}
      />
    </section>
  );
}

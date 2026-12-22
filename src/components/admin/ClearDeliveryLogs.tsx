import { clearCmsLogs } from '@/services/supabase/cms';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { toast } from '@/hooks/useToast';
import {
  deliveryClient,
  deliveryQueryKey,
  type DeliveryScope,
} from './deliveryLogs';

export default function ClearDeliveryLogs({
  scope,
  disabled,
}: {
  scope: DeliveryScope | 'all';
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const client = useQueryClient();
  const clear = useMutation({
    retry: false,
    // Never queue a destructive action for a later reconnect.
    networkMode: 'always',
    mutationFn: async () => {
      if (scope === 'all') return clearCmsLogs();
      const { data, error } = await deliveryClient.rpc('clear_delivery_logs', {
        p_scope: scope,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: async (count) => {
      const scopes: DeliveryScope[] =
        scope === 'all' ? ['event', 'competition', 'push'] : [scope];
      await Promise.all(
        scopes.map(async (item) => {
          const filter = { queryKey: deliveryQueryKey(item) };
          await client.cancelQueries(filter);
          client.setQueriesData(filter, []);
          void client.invalidateQueries(filter);
        })
      );
      void client.invalidateQueries({ queryKey: ['cms-log-counts'] });
      setOpen(false);
      toast.success(
        scope === 'all'
          ? 'Application logs cleared'
          : 'Delivery history cleared',
        count + (count === 1 ? ' log removed.' : ' logs removed.')
      );
    },
  });

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (clear.isPending) return;
        clear.reset();
        setOpen(next);
      }}
    >
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant={scope === 'all' ? 'destructive' : 'outline'}
          disabled={disabled || clear.isPending}
          className={
            scope !== 'all'
              ? 'text-destructive hover:bg-destructive/5 hover:text-destructive'
              : undefined
          }
        >
          <Trash2 /> Clear All Logs
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {scope === 'all'
              ? 'Clear all application logs?'
              : 'Clear all ' + scope + ' delivery logs?'}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {scope === 'all'
              ? 'This permanently deletes all activity and delivery logs, including older entries for both portals. Security audits, subscriptions, user accounts, media and academy records will stay unchanged.'
              : scope === 'push'
                ? 'This permanently removes all push delivery logs for both portals, including records outside the current filters. Subscriptions and announcements will stay unchanged.'
                : 'This permanently removes all ' +
                  scope +
                  ' delivery logs, including older entries. The ' +
                  scope +
                  ' records and other delivery histories will stay unchanged.'}{' '}
            You can’t undo this action.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {clear.isError && (
          <p role="alert" className="text-sm text-destructive">
            Couldn’t confirm the cleanup. Refresh the log and check your access
            before trying again.
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={clear.isPending}>
            Cancel
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            onClick={() => clear.mutate()}
            disabled={clear.isPending || clear.isError}
          >
            {clear.isPending && <Loader2 className="animate-spin" />}
            {clear.isPending ? 'Clearing…' : 'Clear All Logs'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

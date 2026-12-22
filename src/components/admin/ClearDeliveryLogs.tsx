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
  scope: DeliveryScope;
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const client = useQueryClient();
  const clear = useMutation({
    retry: false,
    // Never queue a destructive action for a later reconnect.
    networkMode: 'always',
    mutationFn: async () => {
      const { data, error } = await deliveryClient.rpc('clear_delivery_logs', {
        p_scope: scope,
      });
      if (error) throw error;
      return data;
    },
    onSuccess: async (count) => {
      const filter = { queryKey: deliveryQueryKey(scope) };
      await client.cancelQueries(filter);
      client.setQueriesData(filter, []);
      void client.invalidateQueries(filter);
      setOpen(false);
      toast.success(
        'Delivery history cleared',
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
          variant="outline"
          disabled={disabled || clear.isPending}
          className="text-destructive hover:bg-destructive/5 hover:text-destructive"
        >
          <Trash2 /> Clear All Logs
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Clear all {scope} delivery logs?</AlertDialogTitle>
          <AlertDialogDescription>
            {scope === 'push'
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

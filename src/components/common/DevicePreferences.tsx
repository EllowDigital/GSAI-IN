import { useQuery } from '@tanstack/react-query';
import { Bell, Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { InstallApp } from './InstallApp';
import {
  canEnablePushNotifications,
  syncPushSubscriptionWithBackend,
  type PushPortalScope,
} from '@/utils/pushNotifications';

// These controls are mounted inside each account's isolated query cache.
// Only an already granted permission may be synchronized without a click.
export function useDeviceNotifications(scope: PushPortalScope, active = true) {
  const supported = canEnablePushNotifications();
  const permission = supported ? Notification.permission : 'default';
  const query = useQuery({
    queryKey: ['device-notifications', scope],
    queryFn: () => syncPushSubscriptionWithBackend(scope),
    enabled: active && permission === 'granted',
    staleTime: Infinity,
    retry: false,
    retryOnMount: false,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    networkMode: 'always',
  });
  return { supported, permission, query };
}

export function DevicePreferences({ scope }: { scope: PushPortalScope }) {
  const { supported, permission, query } = useDeviceNotifications(scope);
  const blocked = permission === 'denied';
  const ready = permission === 'granted' && query.isSuccess;
  return (
    <section className="space-y-3 rounded-xl border bg-white p-4 sm:p-5">
      <h2 className="font-semibold">This device</h2>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-52">
          <p className="text-sm font-medium">Academy notifications</p>
          <p role="status" className="mt-1 text-sm text-muted-foreground">
            {!supported
              ? 'Push is unavailable here. Check the portal for updates.'
              : blocked
                ? 'Allow notifications in your browser settings, then reload.'
                : query.isFetching
                  ? 'Connecting this device…'
                  : query.isError
                    ? query.error.message
                    : ready
                      ? 'This device is registered for updates. Manage permissions in your browser.'
                      : 'Receive updates on this device. Use a personal browser profile.'}
          </p>
        </div>
        {supported &&
          !blocked &&
          (ready ? (
            <span className="inline-flex items-center gap-1 text-sm font-medium text-teal-800">
              <Check className="size-4" />
              Enabled
            </span>
          ) : (
            <Button
              type="button"
              className="min-h-11"
              variant="outline"
              disabled={query.isFetching}
              onClick={() => void query.refetch({ cancelRefetch: false })}
            >
              {query.isFetching ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Bell />
              )}
              {query.isError ? 'Try again' : 'Enable notifications'}
            </Button>
          ))}
      </div>
      <InstallApp />
    </section>
  );
}

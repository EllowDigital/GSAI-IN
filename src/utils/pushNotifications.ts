import { supabase } from '@/services/supabase/client';
import { withTimeout } from '@/utils/withTimeout';

const VAPID_PUBLIC_KEY = import.meta.env.VITE_WEB_PUSH_PUBLIC_KEY || '';

export type PushPortalScope = 'admin' | 'student';

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }

  return outputArray;
}

export function canEnablePushNotifications() {
  return (
    typeof window !== 'undefined' &&
    window.isSecureContext &&
    import.meta.env.PROD &&
    'Notification' in window &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    Boolean(VAPID_PUBLIC_KEY)
  );
}

export async function ensurePushPermission() {
  if (!('Notification' in window)) return 'denied';

  if (Notification.permission === 'granted') return 'granted';
  if (Notification.permission === 'denied') return 'denied';

  const permission = await Notification.requestPermission();
  return permission;
}

export async function ensurePushSubscription() {
  if (!canEnablePushNotifications()) {
    throw new Error(
      'Push notifications are not available on this device/browser.'
    );
  }

  const permission = await ensurePushPermission();
  if (permission !== 'granted') {
    throw new Error('Push notification permission is not granted.');
  }

  const registration: ServiceWorkerRegistration = await withTimeout(
    navigator.serviceWorker.ready,
    10000,
    'The app is still starting. Please try again.'
  );
  const existing = await registration.pushManager.getSubscription();
  if (existing) return existing;

  return registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
  });
}

export async function syncPushSubscriptionWithBackend(
  portalScope: PushPortalScope
) {
  const subscription = await ensurePushSubscription();
  const client =
    portalScope === 'student'
      ? (await import('@/services/supabase/studentClient')).studentSupabase
      : supabase;
  const {
    data: { session },
  } = await client.auth.getSession();

  if (!session?.access_token)
    throw new Error('Sign in again before enabling notifications.');
  const { data, error } = await client.functions.invoke(
    'save-push-subscription',
    {
      body: {
        portal_scope: portalScope,
        subscription: subscription.toJSON(),
        user_agent: navigator.userAgent,
        metadata: {
          source: 'web_app',
          path: window.location.pathname,
        },
      },
    }
  );

  if (error || data?.success !== true) {
    if (error?.context?.status === 409)
      throw new Error(
        'This browser is linked to another account. Use a separate browser profile.'
      );
    throw new Error(
      'Could not register this device. Check your connection and try again.'
    );
  }

  return { synced: true, subscription };
}

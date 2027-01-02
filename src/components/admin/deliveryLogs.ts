export { supabase as deliveryClient } from '@/services/supabase/client';
export type DeliveryScope = 'push' | 'event' | 'competition';
// Batch notices are shown but kept: the log is how an admin confirms the
// one-time announcement went out before sending it again.
export type AnnouncementLogType = Exclude<DeliveryScope, 'push'> | 'batch';

export function deliveryQueryKey(scope: DeliveryScope | 'batch') {
  return scope === 'push'
    ? ['push-notification-delivery-logs']
    : ['announcement-delivery-logs', scope];
}

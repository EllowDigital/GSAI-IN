export { supabase as deliveryClient } from '@/services/supabase/client';
export type DeliveryScope = 'push' | 'event' | 'competition';

export function deliveryQueryKey(scope: DeliveryScope) {
  return scope === 'push'
    ? ['push-notification-delivery-logs']
    : ['announcement-delivery-logs', scope];
}

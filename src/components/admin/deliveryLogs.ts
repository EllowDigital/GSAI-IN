import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { supabase } from '@/services/supabase/client';

export type DeliveryScope = 'push' | 'event' | 'competition';

// Reuse the active admin session. The integration schema includes both delivery
// tables, while the generated service schema predates them.
type DeliveryDatabase = Database & {
  public: {
    Functions: {
      clear_delivery_logs: {
        Args: { p_scope: DeliveryScope };
        Returns: number;
      };
    };
  };
};

export const deliveryClient =
  supabase as unknown as SupabaseClient<DeliveryDatabase>;

export function deliveryQueryKey(scope: DeliveryScope) {
  return scope === 'push'
    ? ['push-notification-delivery-logs']
    : ['announcement-delivery-logs', scope];
}

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';

export function useAdminCounts() {
  return useQuery({
    queryKey: ['admin-notification-counts'],
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase
        .rpc('admin_queue_counts')
        .abortSignal(signal)
        .single();
      if (error) throw error;
      return {
        pendingEnrollments: data.pending_enrollments,
        unpaidFees: data.unpaid_fees,
      };
    },
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    staleTime: 30_000,
  });
}

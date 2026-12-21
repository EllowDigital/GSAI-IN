import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';

export function useAdminCounts() {
  return useQuery({
    queryKey: ['admin-notification-counts'],
    queryFn: async () => {
      const [enrollments, fees] = await Promise.all([
        supabase
          .from('enrollment_requests')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'pending'),
        supabase
          .from('fees')
          .select('id', { count: 'exact', head: true })
          .eq('status', 'unpaid'),
      ]);
      if (enrollments.error) throw enrollments.error;
      if (fees.error) throw fees.error;
      return {
        pendingEnrollments: enrollments.count ?? 0,
        unpaidFees: fees.count ?? 0,
      };
    },
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}

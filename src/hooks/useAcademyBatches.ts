import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';
import type { AcademyBatch } from '@/utils/batchTimings';

export const academyBatchesKey = ['academy-batches'];

// Batches created in the admin batch manager. Visitors and students receive
// only the active ones; admins receive all of them.
export function useAcademyBatches(client: typeof supabase = supabase) {
  return useQuery({
    queryKey: academyBatchesKey,
    queryFn: async (): Promise<AcademyBatch[]> => {
      const { data, error } = await client
        .from('academy_batches')
        .select(
          'id, name, program_name, min_age, max_age, days, start_time, end_time, note, is_active, display_order'
        )
        .order('display_order')
        .order('start_time');
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
  });
}

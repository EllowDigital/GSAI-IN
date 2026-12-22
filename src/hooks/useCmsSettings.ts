import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';
import { toast } from '@/hooks/useToast';

export const chartPeriods = [3, 6, 12];
const key = 'cms_chart_months';
const queryKey = ['academy-settings', key];

export function useChartPeriod() {
  return useQuery({
    queryKey,
    staleTime: 300_000,
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase
        .from('academy_settings')
        .select('value')
        .eq('key', key)
        .abortSignal(signal)
        .maybeSingle();
      if (error) throw error;
      const months = Number(data?.value);
      return chartPeriods.includes(months) ? months : 6;
    },
  });
}
export function useSaveChartPeriod() {
  const client = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: async (months: number) => {
      if (!chartPeriods.includes(months))
        throw new Error('Invalid chart period');
      const { data, error } = await supabase
        .from('academy_settings')
        .upsert(
          {
            key,
            value: String(months),
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'key' }
        )
        .select('value')
        .single();
      if (error) throw error;
      return Number(data.value);
    },
    onSuccess: (months) => {
      client.setQueryData(queryKey, months);
      toast.success('Dashboard preference saved');
    },
    onError: () =>
      toast.error(
        'Could not update the dashboard',
        'Check your access and try again.'
      ),
  });
}

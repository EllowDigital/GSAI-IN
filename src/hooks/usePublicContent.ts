import { useEffect } from 'react';
import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';
import { IS_SUPABASE_CONFIGURED } from '@/services/supabase/constants';
import type { Tables } from '@/services/supabase/types';

export type EventRow = Tables<'events'>;
type PublicTable =
  'news' | 'events' | 'blogs' | 'gallery_images' | 'competitions';

function retryRead(count: number, error: Error) {
  if ('code' in error && /^(42|22|PGRST)/.test(String(error.code)))
    return false;
  return count < 1;
}

// A full listing can serve a smaller homepage preview. Never use a partial
// list for the full page, and never share keys with a management screen.
export function usePublicList<T>(
  table: PublicTable,
  read: (limit?: number) => Promise<T[]>,
  limit?: number
) {
  const client = useQueryClient();
  const namespace = table === 'gallery_images' ? 'gallery-images' : table;
  const fullKey = [namespace, 'public', 'all'];
  const preview = limit && !client.getQueryData(fullKey) ? limit : undefined;
  const query = useQuery({
    queryKey: preview ? [namespace, 'public', 'preview', preview] : fullKey,
    queryFn: () => read(preview),
    select: limit ? (rows) => rows.slice(0, limit) : undefined,
    staleTime: 120000,
    gcTime: 1800000,
    enabled: IS_SUPABASE_CONFIGURED,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: retryRead,
  });

  useEffect(() => {
    if (!IS_SUPABASE_CONFIGURED) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const queryKey = [namespace, 'public'];
    const channel = supabase
      .channel('public-list-' + table)
      .on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          timer = undefined;
          void client.invalidateQueries({ queryKey });
        }, 300);
      })
      .subscribe();
    return () => {
      if (timer !== undefined) {
        clearTimeout(timer);
        void client.invalidateQueries({ queryKey, refetchType: 'none' });
      }
      void supabase.removeChannel(channel);
    };
  }, [client, namespace, table]);
  return query;
}

export function useEventsQuery(limit?: number) {
  return usePublicList(
    'events',
    async (size) => {
      const request = supabase
        .from('events')
        .select('*')
        .order('from_date', { ascending: false })
        .order('id', { ascending: false });
      const { data, error } = await (size ? request.limit(size) : request);
      if (error) throw error;
      return data;
    },
    limit
  );
}

export function useNewsQuery(limit?: number) {
  return usePublicList(
    'news',
    async (size) => {
      const request = supabase
        .from('news')
        .select('id,title,short_description,date,image_url,status,created_by')
        .ilike('status', 'published')
        .order('date', { ascending: false });
      const { data, error } = await (size ? request.limit(size) : request);
      if (error) throw error;
      return data;
    },
    limit
  );
}

export function useGalleryQuery() {
  return usePublicList('gallery_images', async () => {
    const { data, error } = await supabase
      .from('gallery_images')
      .select('id,image_url,caption,tag,created_at')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    return data;
  });
}

export function useBlogsQuery(limit?: number) {
  return usePublicList(
    'blogs',
    async (size) => {
      const request = supabase
        .from('blogs')
        .select('id,image_url,title,description,published_at')
        .lte('published_at', new Date().toISOString())
        .order('published_at', { ascending: false });
      const { data, error } = await (size ? request.limit(size) : request);
      if (error) throw error;
      return data;
    },
    limit
  );
}

export function publicBlog(id: string) {
  return queryOptions({
    queryKey: ['blogs', 'public', 'detail', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('blogs')
        .select(
          'id,title,description,content,image_url,published_at,created_by'
        )
        .eq('id', id)
        .lte('published_at', new Date().toISOString())
        .single();
      if (error) throw error;
      return data;
    },
    staleTime: 120000,
    refetchOnMount: true,
    retry: retryRead,
  });
}

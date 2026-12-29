import { isTimeoutError, withTimeout } from '@/utils/withTimeout';
import { useEffect } from 'react';
import { queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';
import { IS_SUPABASE_CONFIGURED } from '@/services/supabase/constants';
import type { Tables } from '@/services/supabase/types';

export type EventRow = Pick<
  Tables<'events'>,
  | 'id'
  | 'title'
  | 'description'
  | 'date'
  | 'from_date'
  | 'end_date'
  | 'image_url'
  | 'tag'
  | 'location'
>;
export type NewsRow = Pick<
  Tables<'news'>,
  | 'id'
  | 'title'
  | 'short_description'
  | 'date'
  | 'image_url'
  | 'status'
  | 'created_by'
>;
const eventFields =
  'id,title,description,date,from_date,end_date,image_url,tag,location';
const newsFields =
  'id,title,short_description,date,image_url,status,created_by';
type PublicTable =
  'news' | 'events' | 'blogs' | 'gallery_images' | 'competitions';

function retryRead(count: number, error: Error) {
  if (isTimeoutError(error) || !navigator.onLine) return false;
  if ('code' in error && /^(42|22|PGRST)/.test(String(error.code)))
    return false;
  return count < 1;
}

// Let React Query handle the single retry. Combining SDK retries with query
// retries leaves navigation waiting through several rounds of backoff.
async function readPublic<T>(
  signal: AbortSignal,
  read: (request: AbortSignal) => Promise<T>
): Promise<T> {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal.addEventListener('abort', cancel, { once: true });
  try {
    return await withTimeout(read(controller.signal));
  } finally {
    signal.removeEventListener('abort', cancel);
    cancel();
  }
}

// A full listing can serve a smaller homepage preview. Never use a partial
// list for the full page, and never share keys with a management screen.
export function usePublicList<T>(
  table: PublicTable,
  read: (limit: number | undefined, signal: AbortSignal) => Promise<T[]>,
  limit?: number
) {
  const client = useQueryClient();
  const namespace = table === 'gallery_images' ? 'gallery-images' : table;
  const fullKey = [namespace, 'public', 'all'];
  const preview = limit && !client.getQueryData(fullKey) ? limit : undefined;
  const query = useQuery({
    queryKey: preview ? [namespace, 'public', 'preview', preview] : fullKey,
    queryFn: ({ signal }) =>
      readPublic(signal, (request) => read(preview, request)),
    select: limit ? (rows) => rows.slice(0, limit) : undefined,
    staleTime: 120000,
    gcTime: 1800000,
    enabled: IS_SUPABASE_CONFIGURED,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    networkMode: 'always',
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
    async (size, signal) => {
      const request = supabase
        .from('events')
        .select(eventFields)
        .order('from_date', { ascending: false })
        .order('id', { ascending: false });
      const { data, error } = await (size ? request.limit(size) : request)
        .abortSignal(signal)
        .retry(false);
      if (error) throw error;
      return data;
    },
    limit
  );
}

export function useNewsQuery(limit?: number) {
  return usePublicList(
    'news',
    async (size, signal) => {
      const request = supabase
        .from('news')
        .select(newsFields)
        .ilike('status', 'published')
        .order('date', { ascending: false });
      const { data, error } = await (size ? request.limit(size) : request)
        .abortSignal(signal)
        .retry(false);
      if (error) throw error;
      return data;
    },
    limit
  );
}

export function useGalleryQuery() {
  return usePublicList('gallery_images', async (_, signal) => {
    const { data, error } = await supabase
      .from('gallery_images')
      .select('id,image_url,caption,tag,created_at')
      .order('created_at', { ascending: false })
      .limit(100)
      .abortSignal(signal)
      .retry(false);
    if (error) throw error;
    return data;
  });
}

export function useBlogsQuery(limit?: number) {
  return usePublicList(
    'blogs',
    async (size, signal) => {
      const request = supabase
        .from('blogs')
        .select('id,image_url,title,description,published_at')
        .lte('published_at', new Date().toISOString())
        .order('published_at', { ascending: false });
      const { data, error } = await (size ? request.limit(size) : request)
        .abortSignal(signal)
        .retry(false);
      if (error) throw error;
      return data;
    },
    limit
  );
}

/** Small independent collections that don't use realtime subscriptions. */
export function usePublicCollection<T>(
  key: readonly string[],
  read: (signal: AbortSignal) => Promise<T[]>
) {
  return useQuery({
    queryKey: key,
    queryFn: ({ signal }) => readPublic(signal, read),
    enabled: IS_SUPABASE_CONFIGURED,
    staleTime: 600000,
    gcTime: 1800000,
    refetchOnWindowFocus: false,
    networkMode: 'always',
    retry: retryRead,
  });
}

const detailOptions = {
  staleTime: 120000,
  refetchOnMount: true,
  networkMode: 'always',
  retry: retryRead,
} as const;

// News and events use exactly the same public columns in lists and details.
// Keep the original freshness timestamp. Blog lists omit the article body.
function useListedRow<T extends { id: string }>(
  table: 'news' | 'events',
  id: string
) {
  const client = useQueryClient();
  const listed = client.getQueryCache().find<T[]>({
    queryKey: [table, 'public', 'all'],
    exact: true,
  });
  if (!listed || listed.isStaleByTime(detailOptions.staleTime)) return {};
  const { state } = listed;
  return {
    initialData: () => state.data?.find((row) => row.id === id),
    initialDataUpdatedAt: state.dataUpdatedAt,
  };
}

export function usePublicEvent(id: string) {
  const listed = useListedRow<EventRow>('events', id);
  return useQuery({
    ...listed,
    ...detailOptions,
    enabled: !!id && IS_SUPABASE_CONFIGURED,
    queryKey: ['events', 'public', 'detail', id],
    queryFn: ({ signal }) =>
      readPublic(signal, (request) =>
        readDetail(
          supabase
            .from('events')
            .select(eventFields)
            .eq('id', id)
            .abortSignal(request)
            .maybeSingle()
            .retry(false)
        )
      ),
  });
}

export function usePublicNews(id: string) {
  const listed = useListedRow<NewsRow>('news', id);
  return useQuery({
    ...listed,
    ...detailOptions,
    enabled: !!id && IS_SUPABASE_CONFIGURED,
    queryKey: ['news', 'public', 'detail', id],
    queryFn: ({ signal }) =>
      readPublic(signal, (request) =>
        readDetail(
          supabase
            .from('news')
            .select(newsFields)
            .ilike('status', 'published')
            .eq('id', id)
            .abortSignal(request)
            .maybeSingle()
            .retry(false)
        )
      ),
  });
}

async function readDetail<T>(
  request: PromiseLike<{ data: T | null; error: unknown }>
): Promise<T | null> {
  const { data, error } = await request;
  if (error) throw error;
  return data;
}

export function publicBlog(id: string) {
  return queryOptions({
    queryKey: ['blogs', 'public', 'detail', id],
    ...detailOptions,
    enabled: !!id && IS_SUPABASE_CONFIGURED,
    queryFn: ({ signal }) =>
      readPublic(signal, (request) =>
        readDetail(
          supabase
            .from('blogs')
            .select(
              'id,title,description,content,image_url,published_at,created_by'
            )
            .eq('id', id)
            .lte('published_at', new Date().toISOString())
            .abortSignal(request)
            .maybeSingle()
            .retry(false)
        )
      ),
  });
}

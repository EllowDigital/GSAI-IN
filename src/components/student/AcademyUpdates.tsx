import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Images,
  Newspaper,
  Trophy,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { studentSupabase as db } from '@/services/supabase/studentClient';
import { Skeleton } from '@/components/ui/skeleton';

type Update = {
  id: string;
  title: string;
  date: string;
  image_url: string | null;
};
const sections = {
  news: {
    title: 'Academy news',
    icon: Newspaper,
    archive: '/news',
    detail: '/news/',
  },
  blogs: {
    title: 'Latest articles',
    icon: BookOpen,
    archive: '/blogs',
    detail: '/blog/',
  },
  gallery: {
    title: 'Gallery',
    icon: Images,
    archive: '/gallery',
    detail: '/gallery',
  },
} as const;
type Section = keyof typeof sections;

async function load(section: Section, signal: AbortSignal): Promise<Update[]> {
  if (section === 'news') {
    const { data, error } = await db
      .from('news')
      .select('id,title,date,image_url')
      .ilike('status', 'published')
      .order('date', { ascending: false })
      .limit(4)
      .abortSignal(signal);
    if (error) throw error;
    return data;
  }
  if (section === 'blogs') {
    const { data, error } = await db
      .from('blogs')
      .select('id,title,published_at,image_url')
      .lte('published_at', new Date().toISOString())
      .order('published_at', { ascending: false })
      .limit(4)
      .abortSignal(signal);
    if (error) throw error;
    return data.map((row) => ({ ...row, date: row.published_at }));
  }
  const { data, error } = await db
    .from('gallery_images')
    .select('id,caption,tag,created_at,image_url')
    .order('created_at', { ascending: false })
    .limit(6)
    .abortSignal(signal);
  if (error) throw error;
  return data.map((row) => ({
    ...row,
    title: row.caption || row.tag || 'Academy photo',
    date: row.created_at,
  }));
}

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
});
function FeedSection({ section }: { section: Section }) {
  const { title, icon: Icon, archive, detail } = sections[section];
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['student-feed', section],
    queryFn: ({ signal }) => load(section, signal),
  });
  const gallery = section === 'gallery';
  return (
    <section
      className={
        'min-w-0 overflow-hidden rounded-2xl border bg-card shadow-sm ' +
        (gallery ? 'md:col-span-2' : '')
      }
    >
      <header className="flex flex-wrap items-center justify-between gap-1 border-b px-4 py-2 sm:px-5">
        <h2 className="flex items-center gap-2 font-bold">
          <Icon size={18} className="text-primary" />
          {title}
        </h2>
        <Link
          to={archive}
          aria-label={'View all ' + title.toLowerCase()}
          className="inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-primary hover:underline"
        >
          View all <ArrowUpRight size={15} />
        </Link>
      </header>
      {isPending && (
        <div
          role="status"
          aria-label={'Loading ' + title}
          className="space-y-3 p-4"
        >
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      )}
      {isError && (
        <p role="alert" className="p-4 text-sm">
          Couldn’t update {title.toLowerCase()}.{' '}
          <button
            onClick={() => void refetch()}
            className="font-semibold text-primary underline"
          >
            Retry
          </button>
        </p>
      )}
      {data?.length === 0 && !isError && (
        <p className="p-6 text-sm text-muted-foreground">
          {gallery
            ? 'Photos will appear here after the next upload.'
            : 'No posts yet.'}
        </p>
      )}
      {!!data?.length && (
        <div
          className={
            gallery
              ? 'grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-6'
              : 'divide-y'
          }
        >
          {data.map((item) => (
            <Link
              key={item.id}
              to={gallery ? archive : detail + item.id}
              className={
                gallery
                  ? 'group min-w-0'
                  : 'group flex min-h-20 items-center gap-3 px-4 py-3 hover:bg-muted/50 sm:px-5'
              }
            >
              <div
                className={
                  'grid shrink-0 place-items-center overflow-hidden rounded-xl bg-muted text-muted-foreground ' +
                  (gallery ? 'aspect-[4/3] w-full' : 'size-14')
                }
              >
                {item.image_url && (
                  <img
                    alt=""
                    src={item.image_url}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      e.currentTarget.hidden = true;
                    }}
                    className="col-start-1 row-start-1 size-full object-cover"
                  />
                )}
                <Icon className="col-start-1 row-start-1 size-5 [img:not([hidden])+&]:hidden" />
              </div>
              <div className="min-w-0">
                <h3
                  className={
                    'line-clamp-2 text-sm font-semibold leading-5 group-hover:text-primary ' +
                    (gallery ? 'mt-2' : '')
                  }
                >
                  {item.title}
                </h3>
                {!gallery && Number.isFinite(Date.parse(item.date)) && (
                  <time
                    className="mt-1 block text-xs text-muted-foreground"
                    dateTime={item.date}
                  >
                    {dateFormat.format(new Date(item.date))}
                  </time>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export default function AcademyUpdates() {
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        {(
          [
            ['events', 'Events', 'See dates and locations', CalendarDays],
            [
              'competitions',
              'Competitions',
              'Register and download certificates',
              Trophy,
            ],
          ] as const
        ).map(([tab, title, subtitle, Icon]) => (
          <Link
            key={tab}
            to={'?tab=' + tab}
            className="flex items-center gap-3 rounded-xl border bg-card p-4 hover:border-primary/60"
          >
            <Icon className="size-10 shrink-0 rounded-xl bg-primary/10 p-2 text-primary" />
            <div className="flex-1">
              <h2 className="font-semibold">{title}</h2>
              <p className="text-sm text-muted-foreground">{subtitle}</p>
            </div>
            <ArrowUpRight size={18} className="shrink-0 text-primary" />
          </Link>
        ))}
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        <FeedSection section="news" />
        <FeedSection section="blogs" />
        <FeedSection section="gallery" />
      </div>
    </>
  );
}

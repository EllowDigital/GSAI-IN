import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Clock,
  ImageIcon,
  MapPin,
  User,
} from 'lucide-react';
import { SmartImage } from '@/components/ui/smart-image';
import { ListingNotice, PublicSkeleton } from './PublicLoading';

type GridProps = {
  label: string;
  empty: string;
  archive?: string;
  query: {
    isLoading: boolean;
    isFetching: boolean;
    error: unknown;
    refetch: () => void;
  };
  children: ReactNode[];
};
export function UpdateGrid({
  label,
  empty,
  query,
  children,
  archive,
}: GridProps) {
  if (query.isLoading)
    return <PublicSkeleton label={label} count={archive ? 3 : 6} />;
  if (!children.length)
    return (
      <ListingNotice
        label={label}
        empty={empty}
        retry={query.error ? () => void query.refetch() : undefined}
        busy={query.isFetching}
      />
    );
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {children}
      </div>
      {archive && (
        <div className="mt-8 text-center">
          <Link to={archive} className="gs-btn">
            View all {label}
            <ArrowRight aria-hidden size={16} />
          </Link>
        </div>
      )}
    </>
  );
}

type CardProps = {
  title: string;
  image: string | null;
  date: string;
  description: string | null;
  href: string;
  preview?: boolean;
  tag?: string | null;
  location?: string;
  minutes?: number;
  busy?: boolean;
  onRead: () => void;
};
export function UpdateCard({
  title,
  image,
  date,
  description,
  href,
  preview,
  location,
  tag,
  minutes,
  busy,
  onRead,
}: CardProps) {
  const Heading = preview ? 'h3' : 'h2';
  return (
    <article className="gs-card group flex flex-col overflow-hidden">
      <div className="relative aspect-video overflow-hidden bg-ink-elevated">
        {image ? (
          <SmartImage
            src={image}
            alt={title}
            telemetryContext="academy-updates"
            sizes="(min-width: 1320px) 390px, (min-width: 1024px) 31vw, (min-width: 640px) 46vw, 100vw"
            imgClassName="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.035]"
          />
        ) : (
          <div
            aria-hidden
            className="grid h-full place-items-center text-bone/35"
          >
            <ImageIcon size={40} />
          </div>
        )}
        {tag && (
          <span className="pointer-events-none absolute left-3 top-3 max-w-[calc(100%-1.5rem)] truncate rounded-full bg-ember px-3 py-1 text-xs font-semibold text-ember-foreground">
            {tag}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-bone/75">
          <span className="inline-flex items-center gap-2">
            <Calendar aria-hidden className="size-4 shrink-0 text-ember" />
            {date}
          </span>
          {minutes && (
            <span className="inline-flex items-center gap-2">
              <Clock aria-hidden className="size-4 text-ember" />
              {minutes} min read
            </span>
          )}
        </div>
        <Heading className="text-xl transition-colors group-hover:text-ember">
          <Link
            to={href}
            className="hover:underline underline-offset-4 focus-visible:underline"
          >
            {title}
          </Link>
        </Heading>
        {description && (
          <p className="mb-2 line-clamp-3 text-sm leading-relaxed text-bone/70">
            {description}
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-bone/10 pt-3">
          <span className="flex items-center gap-2 text-sm text-bone/75">
            {location ? (
              <>
                <MapPin aria-hidden className="size-4 shrink-0 text-ember" />
                {location}
              </>
            ) : minutes ? (
              <>
                <User aria-hidden className="size-4 text-ember" />
                Ghatak Sports Academy India Team
              </>
            ) : (
              'Academy update'
            )}
          </span>
          <button
            type="button"
            className="gs-link"
            aria-label={(busy ? 'Opening ' : 'Read more about ') + title}
            aria-disabled={busy}
            aria-busy={busy}
            onClick={busy ? undefined : onRead}
          >
            {busy ? 'Opening…' : 'Read more'}
            <ArrowRight aria-hidden size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}

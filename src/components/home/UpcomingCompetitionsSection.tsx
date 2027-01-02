import {
  PublicSkeleton,
  ListingNotice,
} from '@/components/public/PublicLoading';
import { SectionHeader } from '@/components/home/SectionHeader';
import { usePublicCollection } from '@/hooks/usePublicContent';
import React from 'react';

import { supabase } from '@/services/supabase/client';

import { Trophy, Calendar, MapPin, ArrowRight, Users } from 'lucide-react';
import { eventDates } from '@/utils/publicDate';
import { Link } from 'react-router-dom';
import { SmartImage } from '@/components/ui/smart-image';

function StatusBadge({ status }: { status: string }) {
  return status === 'ongoing' ? (
    <span className="inline-flex items-center gap-1.5 rounded-sm bg-ember px-2.5 py-1 text-xs font-bold uppercase tracking-widest text-ember-foreground">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-ember-foreground" />
      Live Now
    </span>
  ) : (
    <span className="inline-flex items-center rounded-sm border border-ember/60 bg-ink/80 px-2.5 py-1 text-xs font-bold uppercase tracking-widest text-ember">
      Upcoming
    </span>
  );
}

export default function UpcomingCompetitionsSection() {
  const {
    data: competitions = [],
    isLoading,
    error,
    refetch,
    isFetching,
  } = usePublicCollection(['public-upcoming-competitions'], async (signal) => {
    const { data, error } = await supabase
      .from('competitions')
      .select(
        'id, name, date, end_date, location_text, description, image_url, status, max_participants'
      )
      .in('status', ['upcoming', 'ongoing'])
      .order('date', { ascending: true })
      .limit(3)
      .abortSignal(signal);
    if (error) throw error;
    return data || [];
  });
  const allLink = (
    <Link to="/competitions" className="gs-link">
      View all competitions <ArrowRight className="h-4 w-4" />
    </Link>
  );

  if (!competitions.length && (isLoading || error))
    return (
      <>
        {isLoading && <PublicSkeleton label="competitions" layout="cards" />}
        {error && !competitions.length && (
          <ListingNotice
            label="competitions"
            retry={() => void refetch()}
            busy={isFetching}
          />
        )}
      </>
    );
  if (competitions.length === 0) {
    return (
      <section id="competitions" className="feed-content">
        <div className="section-stack">
          <SectionHeader
            compact
            eyebrow="Tournaments"
            title="Upcoming"
            accent="Competitions"
            description="Track scheduled championships and register directly through the Student Portal."
          />
          <p className="text-bone/75">
            No upcoming competitions right now. Browse past results.
          </p>
          {allLink}
        </div>
      </section>
    );
  }

  return (
    <section id="competitions" className="feed-content">
      <div className="section-stack">
        <SectionHeader
          compact
          eyebrow="Tournaments"
          title="Upcoming"
          accent="Competitions"
          description="Track scheduled championships and register directly through the Student Portal."
        />
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-bone/75">
            Log in to the Student Portal to register.
          </p>
          {allLink}
        </div>

        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {competitions.map((comp) => (
            <li
              key={comp.id}

              className="gs-card group flex flex-col overflow-hidden"
            >
              <div className="relative aspect-[16/9] overflow-hidden bg-ink-deep">
                {comp.image_url ? (
                  <SmartImage
                    src={comp.image_url}
                    alt={comp.name}
                    telemetryContext="home-competitions"
                    imgClassName="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Trophy
                      className="h-12 w-12 text-ember/50"
                      strokeWidth={1.25}
                      aria-hidden="true"
                    />
                  </div>
                )}
                <div className="absolute left-3 top-3">
                  <StatusBadge status={comp.status} />
                </div>
              </div>

              <div className="flex flex-grow flex-col p-5">
                <h3 className="gs-display text-xl leading-none text-bone">
                  {comp.name}
                </h3>
                {comp.description && (
                  <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-bone/70">
                    {comp.description}
                  </p>
                )}
                <div className="mt-auto flex flex-wrap gap-x-4 gap-y-2 border-t border-ink-line/40 pt-4 text-sm text-bone/70 [&:not(:first-child)]:mt-4">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-ember" />
                    {eventDates(comp.date, comp.end_date).display}
                  </span>
                  {comp.location_text && (
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-ember" />
                      {comp.location_text}
                    </span>
                  )}
                  {comp.max_participants && (
                    <span className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-ember" /> Max{' '}
                      {comp.max_participants}
                    </span>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

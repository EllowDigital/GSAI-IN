import {
  PublicSkeleton,
  ListingNotice,
} from '@/components/public/PublicLoading';
import PublicPageIntro from '@/components/public/PublicPageIntro';
import React from 'react';

import { Calendar, MapPin, Users, ArrowRight } from 'lucide-react';

import { eventDates } from '@/utils/publicDate';
import { Link } from 'react-router-dom';
import Seo from '@/components/seo/Seo';
import { usePublicList } from '@/hooks/usePublicContent';
import { supabase } from '@/services/supabase/client';
import { SmartImage } from '@/components/ui/smart-image';

const AllCompetitionsPage: React.FC = () => {
  const {
    data: competitions = [],
    isLoading,
    error,
    refetch,
    isFetching,
  } = usePublicList('competitions', async (_, signal) => {
    const { data, error } = await supabase
      .from('competitions')
      .select(
        'id, name, date, end_date, location_text, description, image_url, status, max_participants'
      )
      .order('date', { ascending: false })
      .abortSignal(signal)
      .retry(false);
    if (error) throw error;
    return data || [];
  });

  const upcoming = competitions.filter(
    (c) => c.status === 'upcoming' || c.status === 'ongoing'
  );
  const past = competitions.filter((c) => c.status === 'completed');

  const renderCard = (comp: (typeof competitions)[number]) => (
    <div
      key={comp.id}

      className="gs-card group overflow-hidden flex flex-col"
    >
      {comp.image_url && (
        <div className="aspect-video overflow-hidden">
          <SmartImage
            src={comp.image_url}
            alt={comp.name}
            imgClassName="object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.035]"
            sizes="(min-width: 1024px) 31vw, (min-width: 640px) 46vw, 100vw"
          />
        </div>
      )}
      <div className="p-5 sm:p-6 flex flex-col flex-grow">
        <span className="gs-tag self-start mb-3">
          {comp.status === 'ongoing'
            ? 'Live now'
            : comp.status === 'completed'
              ? 'Completed'
              : 'Upcoming'}
        </span>
        <h3 className="text-xl mb-2">{comp.name}</h3>
        {comp.description && (
          <p className="text-sm text-bone/60 line-clamp-3 leading-relaxed mb-4 flex-grow">
            {comp.description}
          </p>
        )}

        <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-bone/65 pt-2 border-t border-bone/10 mt-auto">
          <span className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-ember" />
            {eventDates(comp.date, comp.end_date).display}
          </span>
          {comp.location_text && (
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-ember" /> {comp.location_text}
            </span>
          )}
          {!!comp.max_participants && (
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-ember" /> Max{' '}
              {comp.max_participants}
            </span>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <Seo
        title="All Competitions - Ghatak Sports Academy India"
        description="Browse all competitions, tournaments and championships at Ghatak Sports Academy India. Register via Student Portal to participate."
        canonical="/competitions"
        keywords={[
          'martial arts competitions',
          'karate tournament',
          'taekwondo championship',
          'MMA competition',
          'sports tournament lucknow',
        ]}
      />

      <div className="academy-archive">
        <PublicPageIntro
          scene="tournament"
          ctaTo="/student/dashboard?tab=competitions"
          ctaLabel="Register via Student Portal"
          eyebrow="The competitive spirit"
          title="Competitions &"
          accent="Championships"
          description="Explore academy competitions and championships. Current students can register through the Student Portal."
        />

        {/* Content */}
        <section className="public-page-container pb-20">
          <div className="max-w-7xl mx-auto">
            {isLoading ? (
              <PublicSkeleton label="competitions" />
            ) : (
              !upcoming.length &&
              !past.length && (
                <ListingNotice
                  label="competitions"
                  empty="No competitions yet"
                  busy={isFetching}
                  retry={error ? () => void refetch() : undefined}
                />
              )
            )}
            {/* Upcoming / Ongoing */}
            {upcoming.length > 0 && (
              <div className="mb-16">
                <h2 className="text-2xl sm:text-3xl font-bold text-bone mb-8 flex items-center gap-3">
                  <span className="w-1.5 h-8 bg-gradient-to-b from-ember to-ember rounded-full" />
                  Upcoming & Ongoing
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                  {upcoming.map(renderCard)}
                </div>
              </div>
            )}

            {/* Past */}
            {past.length > 0 && (
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-bone mb-8 flex items-center gap-3">
                  <span className="w-1.5 h-8 bg-gradient-to-b from-bone/60 to-ink-line rounded-full" />
                  Past Competitions
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                  {past.map(renderCard)}
                </div>
              </div>
            )}

            {/* Register CTA */}
            {upcoming.length > 0 && (
              <div className="text-center mt-16">
                <div className="inline-flex flex-col sm:flex-row items-center gap-4 gs-card p-5 sm:p-6">
                  <Link
                    to="/student/dashboard?tab=competitions"
                    className="gs-btn"
                  >
                    Register via Student Portal{' '}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <span className="text-bone/60 text-sm sm:text-base font-medium">
                    Login to register for competitions
                  </span>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
};

export default AllCompetitionsPage;

import PublicPageIntro from '@/components/public/PublicPageIntro';
import React from 'react';

import {
  Trophy,
  Calendar,
  MapPin,
  Users,

  ArrowRight,
  Sparkles,
} from 'lucide-react';

import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import Seo from '@/components/seo/Seo';
import { usePublicList } from '@/hooks/usePublicContent';
import { supabase } from '@/services/supabase/client';
import Spinner from '@/components/ui/spinner';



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
    (c: any) => c.status === 'upcoming' || c.status === 'ongoing'
  );
  const past = competitions.filter((c: any) => c.status === 'completed');

  const renderCard = (comp: any) => (
    <div
      key={comp.id}
      
      className="group relative rounded-2xl border border-bone/10 bg-ink overflow-hidden hover:border-ember/30 transition-all duration-500 flex flex-col"
    >
      {comp.image_url && (
        <div className="h-44 sm:h-52 overflow-hidden relative">
          <img
            src={comp.image_url}
            alt={comp.name}
            className="w-full h-full object-cover group-hover:scale-[1.035] transition-transform duration-700"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-deep/80 via-transparent to-transparent" />
          <div className="absolute top-3 right-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold backdrop-blur-md ${
                comp.status === 'ongoing'
                  ? 'bg-ember/20 text-ember border border-ember/30'
                  : comp.status === 'completed'
                    ? 'bg-ink-elevated/20 text-bone/60 border border-ink-line/30'
                    : 'bg-ember/20 text-ember border border-ember/30'
              }`}
            >
              {comp.status === 'ongoing' ? (
                <>
                  <span className="w-1.5 h-1.5 bg-ember rounded-full animate-pulse" />{' '}
                  Live Now
                </>
              ) : comp.status === 'completed' ? (
                'Completed'
              ) : (
                'Upcoming'
              )}
            </span>
          </div>
        </div>
      )}

      <div
        className={`p-5 sm:p-6 flex flex-col flex-grow ${!comp.image_url ? 'pt-6' : ''}`}
      >
        {!comp.image_url && (
          <div className="mb-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                comp.status === 'ongoing'
                  ? 'bg-ember/20 text-ember border border-ember/30'
                  : comp.status === 'completed'
                    ? 'bg-ink-elevated/20 text-bone/60 border border-ink-line/30'
                    : 'bg-ember/20 text-ember border border-ember/30'
              }`}
            >
              {comp.status === 'ongoing'
                ? '🔴 Live'
                : comp.status === 'completed'
                  ? 'Completed'
                  : 'Upcoming'}
            </span>
          </div>
        )}

        <h3 className="font-bold text-bone text-lg sm:text-xl line-clamp-2 group-hover:text-ember transition-colors duration-300 mb-2">
          {comp.name}
        </h3>

        {comp.description && (
          <p className="text-sm text-bone/60 line-clamp-3 leading-relaxed mb-4 flex-grow">
            {comp.description}
          </p>
        )}

        <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-bone/65 pt-2 border-t border-bone/10 mt-auto">
          <span className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-ember" />
            {format(new Date(comp.date), 'MMM d, yyyy')}
            {comp.end_date && ` – ${format(new Date(comp.end_date), 'MMM d')}`}
          </span>
          {comp.location_text && (
            <span className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-ember" /> {comp.location_text}
            </span>
          )}
          {comp.max_participants && (
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-ember" /> Max{' '}
              {comp.max_participants}
            </span>
          )}
        </div>
      </div>

      <div className="h-0.5 w-full bg-gradient-to-r from-ember via-ember to-ember opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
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

      <div className="academy-archive"><PublicPageIntro
              ctaTo="/student/dashboard?tab=competitions" ctaLabel="Register via Student Portal" eyebrow="The competitive spirit"
              title="Competitions &"
              accent="Championships"
              description="Explore academy competitions and championships. Current students can register through the Student Portal."
            />

        {/* Content */}
        <section className="public-page-container pb-20">
          <div className="max-w-7xl mx-auto">
            {isLoading && (
              <div role="status" className="flex min-h-80 items-center justify-center py-16">
                <div className="flex flex-col items-center gap-4">
                  <Spinner className="text-ember" />
                  <span className="text-bone/60 font-medium">
                    Loading competitions...
                  </span>
                </div>
              </div>
            )}

            {error && (
              <div
                
                
                className="text-center py-16"
              >
                <div className="w-20 h-20 bg-ember/10 rounded-full flex items-center justify-center mx-auto mb-6 border border-ember/20">
                  <Trophy className="w-10 h-10 text-ember" />
                </div>
                <h3 className="text-2xl font-bold text-bone mb-3">
                  Unable to Load Competitions
                </h3>
                <button
                  type="button"
                  disabled={isFetching}
                  onClick={() => void refetch()}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-ember text-ember-foreground rounded-xl font-semibold hover:bg-ember transition-all"
                >
                  Try Again <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {!error && !isLoading && competitions.length === 0 && (
              <div
                
                
                className="text-center py-16"
              >
                <div className="w-24 h-24 bg-ember/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <Trophy className="w-12 h-12 text-ember" />
                </div>
                <h3 className="text-2xl font-bold text-bone mb-3">
                  No Competitions Yet
                </h3>
                <p className="text-bone/60 max-w-md mx-auto">
                  Stay tuned for upcoming tournaments and championships!
                </p>
              </div>
            )}

            {/* Upcoming / Ongoing */}
            {upcoming.length > 0 && (
              <div className="mb-16">
                <h2
                  className="text-2xl sm:text-3xl font-bold text-bone mb-8 flex items-center gap-3"
                  
                  
                  
                >
                  <span className="w-1.5 h-8 bg-gradient-to-b from-ember to-ember rounded-full" />
                  Upcoming & Ongoing
                </h2>
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6"
                  
                  
                  
                  
                >
                  {upcoming.map(renderCard)}
                </div>
              </div>
            )}

            {/* Past */}
            {past.length > 0 && (
              <div>
                <h2
                  className="text-2xl sm:text-3xl font-bold text-bone mb-8 flex items-center gap-3"
                  
                  
                  
                >
                  <span className="w-1.5 h-8 bg-gradient-to-b from-bone/60 to-ink-line rounded-full" />
                  Past Competitions
                </h2>
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6"
                  
                  
                  
                  
                >
                  {past.map(renderCard)}
                </div>
              </div>
            )}

            {/* Register CTA */}
            {upcoming.length > 0 && (
              <div
                
                
                
                
                className="text-center mt-16"
              >
                <div className="inline-flex flex-col sm:flex-row items-center gap-4 bg-ink p-6 rounded-2xl border border-bone/10">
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

import {
  PublicSkeleton,
  ListingNotice,
} from '@/components/public/PublicLoading';
import { usePublicCollection } from '@/hooks/usePublicContent';
import { Link } from 'react-router-dom';
import React from 'react';

import { supabase } from '@/services/supabase/client';

import { Medal, ArrowRight } from 'lucide-react';
import { SectionHeader } from '@/components/home/SectionHeader';

const MEDAL_MAP: Record<string, { label: string; color: string }> = {
  gold: { label: 'Gold', color: 'text-medal-gold' },
  silver: { label: 'Silver', color: 'text-medal-silver' },
  bronze: { label: 'Bronze', color: 'text-medal-bronze' },
};

export default function CompetitionResultsSection() {
  const {
    data: results = [],
    isLoading,
    error,
    refetch,
    isFetching,
  } = usePublicCollection(['public-achievements'], async (signal) => {
    const { data, error } = await supabase
      .from('competition_registrations')
      .select('position, students(name, program), competitions(name, date)')
      .in('position', ['gold', 'silver', 'bronze'])
      .order('registered_at', { ascending: false })
      .limit(12)
      .abortSignal(signal)
      .retry(false);
    if (error) throw error;
    return data ?? [];
  });
  if (!isLoading && !error && !results.length) return null;
  return (
    <section id="results" className="section-shell gs-section">
      <div className="section-stack">
        <SectionHeader
          eyebrow="Our Champions"
          title="Competition"
          accent="Results"
          description="Celebrating the achievements of our martial arts athletes on the national and international stage."
          action={
            <Link to="/competitions" className="gs-link">
              View upcoming competitions <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />

        {isLoading && (
          <PublicSkeleton label="competition results" layout="quotes" />
        )}
        {error && !results.length && (
          <ListingNotice
            label="competition results"
            retry={() => void refetch()}
            busy={isFetching}
          />
        )}
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {results.map((r, i) => {
            const medal = MEDAL_MAP[r.position] || MEDAL_MAP.gold;
            return (
              <li
                key={i}

                className="gs-card flex items-center gap-4 p-4 sm:p-5"
              >
                <div
                  className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-sm border border-ink-line/60 ${medal.color}`}
                >
                  <Medal className="h-6 w-6" strokeWidth={1.75} />
                  <span className="mt-0.5 text-[9px] font-bold uppercase tracking-widest">
                    {medal.label}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-semibold text-bone">
                    {r.students?.name}
                  </p>
                  <p className="text-sm text-bone/60">{r.competitions?.name}</p>
                  {r.students?.program && (
                    <p className="mt-1 text-xs font-semibold uppercase tracking-widest text-bone/65">
                      {r.students.program}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

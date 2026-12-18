import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';
import { motion } from 'framer-motion';
import { Trophy, Calendar, MapPin, ArrowRight, Users } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import { SmartImage } from '@/components/ui/smart-image';
import { SectionHeader } from '@/components/home/SectionHeader';

const variants = {
  container: {
    hidden: {},
    visible: { transition: { staggerChildren: 0.08 } },
  },
  card: {
    hidden: { opacity: 0, y: 24 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.45 } },
  },
};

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
  const { data: competitions = [], isLoading } = useQuery({
    queryKey: ['public-upcoming-competitions'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('competitions')
        .select(
          'id, name, date, end_date, location_text, description, image_url, status, max_participants'
        )
        .in('status', ['upcoming', 'ongoing'])
        .order('date', { ascending: true })
        .limit(6);
      if (error) throw error;
      return data || [];
    },
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 30,
    refetchOnWindowFocus: false,
  });

  if (isLoading) return null;

  const allLink = (
    <Link to="/competitions" className="gs-link">
      View all competitions <ArrowRight className="h-4 w-4" />
    </Link>
  );

  // Always render the section so the navbar anchor resolves.
  if (competitions.length === 0) {
    return (
      <section
        id="competitions"
        className="section-shell gs-section gs-section-alt"
      >
        <div className="section-stack">
          <SectionHeader
            eyebrow="Competitions"
            title="Compete &"
            accent="Excel"
            description="No upcoming competitions right now. Check back soon or browse past results!"
            action={allLink}
            className="mb-0 border-b-0 pb-0 md:mb-0 lg:pb-0"
          />
        </div>
      </section>
    );
  }

  return (
    <section
      id="competitions"
      className="section-shell gs-section gs-section-alt"
    >
      <div className="section-stack">
        <SectionHeader
          eyebrow="Upcoming Tournaments"
          title="Compete &"
          accent="Excel"
          description="Join upcoming competitions and showcase your martial arts skills. Login to Student Portal to register."
          action={allLink}
        />

        <motion.ul
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
          variants={variants.container}
        >
          {competitions.map((comp: any) => (
            <motion.li
              key={comp.id}
              variants={variants.card}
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
                <h3 className="gs-display line-clamp-2 text-3xl leading-none text-bone">
                  {comp.name}
                </h3>
                {comp.description && (
                  <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-bone/60">
                    {comp.description}
                  </p>
                )}
                <div className="mt-auto flex flex-wrap gap-x-4 gap-y-2 border-t border-ink-line/40 pt-4 text-sm text-bone/70 [&:not(:first-child)]:mt-4">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-ember" />
                    {format(new Date(comp.date), 'MMM d, yyyy')}
                    {comp.end_date &&
                      ` – ${format(new Date(comp.end_date), 'MMM d')}`}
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
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}

import { Link } from 'react-router-dom';
import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';
import { motion } from 'framer-motion';
import { Medal, ArrowRight } from 'lucide-react';
import { SectionHeader } from '@/components/home/SectionHeader';

interface CompResult {
  position: string;
  students: { name: string; program: string } | null;
  competitions: { name: string; date: string } | null;
}

const MEDAL_MAP: Record<string, { label: string; color: string }> = {
  gold: { label: 'Gold', color: 'text-medal-gold' },
  silver: { label: 'Silver', color: 'text-medal-silver' },
  bronze: { label: 'Bronze', color: 'text-medal-bronze' },
};

const variants = {
  container: {
    hidden: {},
    visible: { transition: { staggerChildren: 0.05 } },
  },
  card: {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
  },
};

export default function CompetitionResultsSection() {
  const { data: results = [], isLoading } = useQuery({
    queryKey: ['public-achievements'],
    queryFn: async () => {
      const { data, error } = (await supabase
        .from('competition_registrations')
        .select('position, students(name, program), competitions(name, date)')
        .in('position', ['gold', 'silver', 'bronze'])
        .order('registered_at', { ascending: false })
        .limit(12)) as any;
      if (error) throw error;
      return (data || []) as CompResult[];
    },
    staleTime: 1000 * 60 * 10,
  });

  if (isLoading || results.length === 0) return null;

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

        <motion.ul
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
          variants={variants.container}
        >
          {results.map((r, i) => {
            const medal = MEDAL_MAP[r.position] || MEDAL_MAP.gold;
            return (
              <motion.li
                key={i}
                variants={variants.card}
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
                  <p className="truncate text-base font-semibold text-bone">
                    {r.students?.name}
                  </p>
                  <p className="truncate text-sm text-bone/60">
                    {r.competitions?.name}
                  </p>
                  {r.students?.program && (
                    <p className="mt-1 truncate text-xs font-semibold uppercase tracking-widest text-bone/40">
                      {r.students.program}
                    </p>
                  )}
                </div>
              </motion.li>
            );
          })}
        </motion.ul>
      </div>
    </section>
  );
}

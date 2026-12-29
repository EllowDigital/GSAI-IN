import {
  PublicSkeleton,
  ListingNotice,
} from '@/components/public/PublicLoading';
import { usePublicCollection } from '@/hooks/usePublicContent';

import { Star, Quote } from 'lucide-react';
import { supabase } from '@/services/supabase/client';

interface ProgramTestimonialsProps {
  programSlug: string;
  programTitle: string;
}

export default function ProgramTestimonials({
  programSlug,
  programTitle,
}: ProgramTestimonialsProps) {
  const {
    data: testimonials = [],
    isLoading,
    error,
    refetch,
    isFetching,
  } = usePublicCollection(
    ['program-testimonials', programSlug],
    async (signal) => {
      const { data, error } = await supabase
        .from('program_testimonials')
        .select('id, student_name, review, rating')
        .eq('program_slug', programSlug)
        .eq('is_published', true)
        .order('created_at', { ascending: false })
        .limit(6)
        .abortSignal(signal)
        .retry(false);
      if (error) throw error;
      return data ?? [];
    }
  );
  if (!isLoading && !error && !testimonials.length) return null;
  return (
    <section className="py-12 md:py-16 border-t border-bone/10">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-bone mb-8">
          What Students Say About{' '}
          <span className="text-ember">{programTitle}</span>
        </h2>
        {isLoading && (
          <PublicSkeleton label="student reviews" layout="quotes" />
        )}
        {error && !testimonials.length && (
          <ListingNotice
            label="student reviews"
            retry={() => void refetch()}
            busy={isFetching}
          />
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map((t) => (
            <div
              key={t.id}

              className="gs-card p-6"
            >
              <Quote className="w-6 h-6 text-ember/30 absolute top-4 right-4" />
              <div
                role="img"
                aria-label={t.rating + ' out of 5 stars'}
                className="flex gap-0.5 mb-3"
              >
                {Array.from({ length: 5 }).map((_, s) => (
                  <Star
                    key={s}
                    className={`w-4 h-4 ${s < t.rating ? 'text-ember fill-ember' : 'text-bone/35'}`}
                  />
                ))}
              </div>
              <p className="text-bone/75 text-sm leading-relaxed mb-4">
                "{t.review}"
              </p>
              <p className="text-bone font-semibold text-sm">
                — {t.student_name}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

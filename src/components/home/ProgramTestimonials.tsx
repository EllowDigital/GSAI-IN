import { useQuery } from '@tanstack/react-query';

import { Star, Quote } from 'lucide-react';
import { supabase } from '@/services/supabase/client';

interface Testimonial {
  id: string;
  student_name: string;
  review: string;
  rating: number;
}

interface ProgramTestimonialsProps {
  programSlug: string;
  programTitle: string;
}

export default function ProgramTestimonials({
  programSlug,
  programTitle,
}: ProgramTestimonialsProps) {
  const { data: testimonials = [], isLoading: loading } = useQuery({
    queryKey: ['program-testimonials', programSlug],
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase
        .from('program_testimonials' as any)
        .select('id, student_name, review, rating')
        .eq('program_slug', programSlug)
        .eq('is_published', true)
        .order('created_at', { ascending: false })
        .limit(6)
        .abortSignal(signal);
      if (error) throw error;
      return (data ?? []) as unknown as Testimonial[];
    },
    retry: false,
  });
  if (loading || testimonials.length === 0) return null;

  return (
    <section className="py-12 md:py-16 border-t border-white/5">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-white mb-8">
          What Students Say About{' '}
          <span className="text-ember">{programTitle}</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map((t) => (
            <div
              key={t.id}

              className="bg-white/5 rounded-2xl p-6 border border-white/10 relative"
            >
              <Quote className="w-6 h-6 text-ember/30 absolute top-4 right-4" />
              <div className="flex gap-0.5 mb-3">
                {Array.from({ length: 5 }).map((_, s) => (
                  <Star
                    key={s}
                    className={`w-4 h-4 ${s < t.rating ? 'text-ember fill-ember' : 'text-gray-600'}`}
                  />
                ))}
              </div>
              <p className="text-gray-300 text-sm leading-relaxed mb-4">
                "{t.review}"
              </p>
              <p className="text-white font-semibold text-sm">
                — {t.student_name}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

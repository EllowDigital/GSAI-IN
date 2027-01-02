import { useQuery } from '@tanstack/react-query';
import { Sunrise, Sunset, SunMoon, Clock } from 'lucide-react';
import { useAcademyBatches } from '@/hooks/useAcademyBatches';
import { studentSupabase as supabase } from '@/services/supabase/studentClient';
import { isBatch, studentTiming, type Batch } from '@/utils/batchTimings';

const icons = {
  morning: Sunrise,
  evening: Sunset,
  both: SunMoon,
  unassigned: Clock,
};

// The sun travels along its arc: low for morning, setting for evening.
function SunArc({ batch }: { batch: Batch }) {
  return (
    <svg
      viewBox="0 0 120 64"
      className={'student-art batch-arc batch-arc--' + batch}
      aria-hidden="true"
    >
      <path
        d="M8 58 A52 52 0 0 1 112 58"
        fill="none"
        stroke="hsl(var(--border))"
        strokeWidth="2"
        strokeDasharray="3 5"
      />
      <line x1="2" y1="58" x2="118" y2="58" stroke="hsl(var(--border))" />
      <g className="batch-sun">
        <circle r="7" fill="hsl(var(--student-gold))" />
        <circle
          r="11"
          fill="none"
          stroke="hsl(var(--student-gold) / 0.35)"
          strokeWidth="2"
        />
      </g>
    </svg>
  );
}

export default function StudentBatchTimings({
  studentId,
}: {
  studentId: string;
}) {
  const { data: rows = [], isLoading } = useQuery({
    queryKey: ['student-enrolled-programs', studentId, 'batches'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('student_programs')
        .select(
          'program_name, batch, is_primary, academy_batch_id, custom_timing'
        )
        .eq('student_id', studentId)
        .order('is_primary', { ascending: false })
        .order('program_name');
      if (error) throw error;
      return data ?? [];
    },
  });
  const { data: academyBatches, isLoading: batchesLoading } =
    useAcademyBatches(supabase);
  if (isLoading || batchesLoading || !rows.length) return null;

  return (
    <section
      aria-labelledby="student-batches-title"
      className="student-panel p-5 sm:p-6"
    >
      <p className="student-eyebrow">Training schedule</p>
      <h2
        id="student-batches-title"
        className="mt-1 text-lg font-bold tracking-tight sm:text-xl"
      >
        Your training batches
      </h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((row) => {
          const timing = studentTiming(row, academyBatches);
          const { days, time } = timing;
          // The sun shows morning or evening for website batches and a
          // neutral position for academy and custom timings.
          const batch: Batch =
            timing.source === 'none'
              ? 'unassigned'
              : timing.source === 'website' && isBatch(row.batch)
                ? row.batch
                : 'both';
          const Icon = timing.source === 'website' ? icons[batch] : Clock;
          return (
            <li key={row.program_name} className="student-tile min-w-0">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{row.program_name}</p>
                  <p
                    className={
                      'mt-1 inline-flex items-center gap-1.5 text-sm ' +
                      (batch === 'unassigned'
                        ? 'text-muted-foreground'
                        : 'text-primary')
                    }
                  >
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                    {timing.label}
                  </p>
                </div>
                <SunArc batch={batch} />
              </div>
              {batch === 'unassigned' ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  The academy will confirm your batch soon.
                </p>
              ) : (
                <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                  {days && (
                    <>
                      <dt className="text-muted-foreground">Days</dt>
                      <dd>{days}</dd>
                    </>
                  )}
                  <dt className="text-muted-foreground">Time</dt>
                  <dd className="font-semibold tabular-nums">
                    {time || 'Confirmed by the academy'}
                  </dd>
                </dl>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-xs text-muted-foreground">
        Batches are set by the academy. Contact the office to request a change.
      </p>
    </section>
  );
}

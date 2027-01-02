import { Sunrise, Sunset, SunMoon, Clock, PencilLine } from 'lucide-react';
import { useAcademyBatches } from '@/hooks/useAcademyBatches';
import {
  isBatch,
  studentTiming,
  type StudentBatchRow,
} from '@/utils/batchTimings';

const icons = { morning: Sunrise, evening: Sunset, both: SunMoon };

// Small marker beside a programme name; nothing is shown until a timing is set.
export default function BatchTag({
  program,
  batch,
  named,
}: {
  program: string;
  batch?: Omit<StudentBatchRow, 'program_name'>;
  named?: boolean;
}) {
  const { data: academyBatches } = useAcademyBatches();
  const timing = studentTiming(
    { program_name: program, ...batch },
    academyBatches
  );
  if (timing.source === 'none') return null;
  const Icon =
    timing.source === 'custom'
      ? PencilLine
      : timing.source === 'academy'
        ? Clock
        : isBatch(batch?.batch) && batch.batch !== 'unassigned'
          ? icons[batch.batch]
          : Clock;
  const short =
    timing.source === 'custom'
      ? timing.time
      : timing.label.replace(' batches', '').replace(' batch', '');
  return (
    <span
      title={timing.summary}
      className="inline-flex min-w-0 max-w-[14rem] items-center gap-1 text-xs text-muted-foreground"
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">
        <span className={named ? undefined : 'sr-only'}>{program}: </span>
        {short}
      </span>
    </span>
  );
}

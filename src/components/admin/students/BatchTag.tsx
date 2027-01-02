import { Sunrise, Sunset, SunMoon } from 'lucide-react';
import { batchSummary, isBatch } from '@/utils/batchTimings';

const icons = { morning: Sunrise, evening: Sunset, both: SunMoon };

// Small marker beside a programme name; nothing is shown until a batch is set.
export default function BatchTag({
  program,
  batch,
  named,
}: {
  program: string;
  batch?: string;
  named?: boolean;
}) {
  if (!isBatch(batch) || batch === 'unassigned') return null;
  const Icon = icons[batch];
  const summary = batchSummary(program, batch);
  return (
    <span
      title={summary}
      className="inline-flex items-center gap-1 text-xs text-muted-foreground"
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span className={named ? undefined : 'sr-only'}>{program}: </span>
      {summary.split(' · ')[0].replace(' batches', '').replace(' batch', '')}
    </span>
  );
}

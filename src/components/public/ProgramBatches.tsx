import { useAcademyBatches } from '@/hooks/useAcademyBatches';
import {
  academyBatchTime,
  ageLabel,
  batchesForProgram,
} from '@/utils/batchTimings';

// Batches the academy has added in its batch manager, for one programme.
// Nothing is rendered until at least one active batch exists.
export default function ProgramBatches({ program }: { program: string }) {
  const { data = [] } = useAcademyBatches();
  const batches = batchesForProgram(data, program);
  if (!batches.length) return null;
  return (
    <section
      aria-labelledby="program-batches-title"
      className="border-t border-bone/10 px-6 py-5 sm:px-8"
    >
      <h2
        id="program-batches-title"
        className="text-sm font-semibold uppercase tracking-wider text-bone/70"
      >
        Academy batches
      </h2>
      <ul className="mt-3 grid gap-2">
        {batches.map((batch) => (
          <li
            key={batch.id}
            className="min-w-0 rounded-lg border border-bone/10 bg-bone/[0.03] px-4 py-3"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="font-medium text-bone">{batch.name}</p>
              <p className="font-semibold tabular-nums text-ember">
                {academyBatchTime(batch)}
              </p>
            </div>
            <p className="mt-1 text-sm text-bone/70">
              {batch.days} · {ageLabel(batch.min_age, batch.max_age)}
              {batch.note ? ' · ' + batch.note : ''}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

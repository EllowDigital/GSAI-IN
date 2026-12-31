import { memo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowLeftRight, Check } from 'lucide-react';
import { ProgramIcon } from '@/components/icons/ProgramIcons';
import type { Program } from '@/constants/programsData';

type Props = {
  program: Program;
  selected?: boolean;
  limitReached?: boolean;
  onCompare?: (slug: string) => void;
};

export const ProgramCard = memo(function ProgramCard({
  program,
  selected,
  limitReached,
  onCompare,
}: Props) {
  const { slug, title, category, level, desc, ageGroup, duration } = program;
  const Heading = onCompare ? 'h2' : 'h3';
  return (
    <article
      className={
        'gs-card group flex h-full flex-col p-5 sm:p-6 lg:p-7 ' +
        (selected ? 'border-ember' : '')
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ProgramIcon
          slug={slug}
          className="size-14 shrink-0 text-ember transition-transform duration-300 motion-safe:group-hover:-translate-y-1"
        />
        <span className="gs-tag">{category}</span>
      </div>
      <Heading className="mb-2 mt-5 text-[1.65rem] sm:text-3xl">
        <Link
          className="after:absolute after:inset-0"
          to={'/programs/' + slug}
          aria-label={'Learn more about ' + title}
        >
          {title}
          <ArrowUpRight
            aria-hidden
            className="ml-2 inline-block size-5 text-bone/60 transition-colors group-hover:text-ember"
          />
        </Link>
      </Heading>
      <p className="mb-5 flex-1 leading-relaxed text-bone/70">{desc}</p>
      <div className="space-y-1 text-sm leading-relaxed text-bone/75">
        {onCompare && (
          <p>
            {ageGroup} · {duration}
          </p>
        )}
        <p>{level}</p>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 border-t border-bone/10 pt-3">
        <Link
          to={'/enroll?program=' + encodeURIComponent(title)}
          aria-label={'Enroll in ' + title}
          className="gs-link relative"
        >
          Enroll <ArrowUpRight className="size-4" aria-hidden />
        </Link>
        {onCompare && (
          <button
            type="button"
            aria-pressed={selected}
            disabled={limitReached && !selected}
            aria-label={
              (selected
                ? 'Remove ' + title + ' from'
                : 'Add ' + title + ' to') + ' comparison'
            }
            onClick={() => onCompare(slug)}
            className="relative flex min-h-11 items-center gap-2 rounded-full px-2 text-sm text-bone/80 hover:text-ember disabled:opacity-50 aria-pressed:text-ember"
          >
            {selected ? (
              <Check className="size-4" aria-hidden />
            ) : (
              <ArrowLeftRight className="size-4" aria-hidden />
            )}
            {selected ? 'Selected' : 'Compare'}
          </button>
        )}
      </div>
    </article>
  );
});

import React from 'react';

import { cn } from '@/lib/utils';

type SectionHeaderProps = {
  compact?: boolean;
  eyebrow: string;
  title: React.ReactNode;
  /** Part of the heading shown in the ember accent colour. */
  accent?: React.ReactNode;
  description?: React.ReactNode;
  headingId?: string;
  action?: React.ReactNode;
  className?: string;
};

/** Shared editorial heading for the public site's sections. */
export function SectionHeader({
  compact,
  eyebrow,
  title,
  accent,
  description,
  headingId,
  action,
  className,
}: SectionHeaderProps) {
  if (compact)
    return (
      <h2 id={headingId} className="sr-only">
        {title} {accent}
      </h2>
    );
  return (
    <header
      className={cn(
        'section-heading mb-9 grid gap-4 lg:grid-cols-12 lg:items-end lg:gap-12',
        className
      )}
    >
      <div className="lg:col-span-7">
        <p className="gs-eyebrow mb-4">{eyebrow}</p>
        <h2 id={headingId} className="gs-title">
          {title}
          {accent ? (
            <>
              {' '}
              <span className="text-ember">{accent}</span>
            </>
          ) : null}
        </h2>
      </div>
      {(description || action) && (
        <div className="lg:col-span-5">
          {description && (
            <p className="max-w-xl text-base leading-relaxed text-bone/65 sm:text-[1.05rem]">
              {description}
            </p>
          )}
          {action && <div className="mt-2">{action}</div>}
        </div>
      )}
    </header>
  );
}

export default SectionHeader;

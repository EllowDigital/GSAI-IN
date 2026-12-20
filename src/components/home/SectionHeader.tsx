import React from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

type SectionHeaderProps = {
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
  eyebrow,
  title,
  accent,
  description,
  headingId,
  action,
  className,
}: SectionHeaderProps) {
  return (
    <motion.header
      className={cn(
        'mb-10 grid gap-6 border-b border-ink-line/40 pb-8 md:mb-14 lg:grid-cols-12 lg:items-end lg:gap-10 lg:pb-10',
        className
      )}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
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
            <p className="max-w-xl text-base leading-relaxed text-bone/65 sm:text-lg">
              {description}
            </p>
          )}
          {action && <div className="mt-5">{action}</div>}
        </div>
      )}
    </motion.header>
  );
}

export default SectionHeader;

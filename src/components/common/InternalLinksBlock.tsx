import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Link2 } from 'lucide-react';

interface InternalLinkItem {
  to: string;
  label: string;
  description: string;
}

interface InternalLinksBlockProps {
  title?: string;
  items: InternalLinkItem[];
}

export default function InternalLinksBlock({
  title = 'Explore Related Pages',
  items,
}: InternalLinksBlockProps) {
  if (!items.length) return null;

  return (
    <section className="mt-12 mb-12 border-t border-bone/10 pt-9">
      <div className="mb-5 flex items-center gap-2">
        <Link2 className="h-5 w-5 text-ember" />
        <h2 className="text-xl md:text-2xl font-bold text-bone">{title}</h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {items.map((item) => (
          <Link
            key={`${item.to}-${item.label}`}
            to={item.to}
            className="group rounded-xl border border-white/10 bg-ink p-4 transition-colors hover:border-ember/40"
          >
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-sm md:text-base font-semibold text-bone group-hover:text-ember transition-colors">
                {item.label}
              </span>
              <ChevronRight className="h-4 w-4 text-ember" />
            </div>
            <p className="text-xs md:text-sm text-bone/70 leading-relaxed">
              {item.description}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}

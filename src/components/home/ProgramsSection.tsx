import React from 'react';

import { ArrowRight, ArrowLeftRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { programs } from '@/constants/programsData';
import { ProgramCard } from '@/components/public/ProgramCard';
import { SectionHeader } from '@/components/home/SectionHeader';

export default function ProgramsSection() {
  return (
    <section id="programs" className="section-shell gs-section scroll-mt-24">
      <div className="section-stack">
        <SectionHeader
          eyebrow="Training Excellence"
          title="Programs &"
          accent="Training"
          description="Explore a diverse range of martial arts and fitness programs crafted to foster strength, confidence, and personal mastery for all ages and skill levels."
          action={
            <Link to="/programs" className="gs-link">
              View all programs <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {programs.map((program) => (
            <li key={program.slug}>
              <ProgramCard program={program} />
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap items-center gap-3 rounded-lg border border-ink-line/50 bg-ink-elevated/40 p-5">
          <p className="mr-auto text-sm text-bone/65">
            Not sure which discipline fits you?
          </p>
          <Link to="/program-finder" className="gs-link">
            Try the AI program finder <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center md:mt-14">
          <Link to="/contact" className="gs-btn">
            Start Your Journey Today
          </Link>
          <Link to="/programs" className="gs-btn-ghost">
            <ArrowLeftRight className="h-4 w-4" />
            Compare Programs
          </Link>
        </div>
      </div>
    </section>
  );
}

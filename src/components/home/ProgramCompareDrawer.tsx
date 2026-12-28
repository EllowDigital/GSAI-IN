import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { ProgramIcon } from '@/components/icons/ProgramIcons';
import React, { useState, useMemo } from 'react';

import {
  X,
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  Users,
  CalendarDays,
} from 'lucide-react';
import { programs, Program } from '@/constants/programsData';

interface ProgramCompareDrawerProps {
  selected: string[];
  onRemove: (slug: string) => void;
  onClear: () => void;
}

export default function ProgramCompareDrawer({
  selected,
  onRemove,
  onClear,
}: ProgramCompareDrawerProps) {
  const selectedPrograms = useMemo(
    () =>
      selected
        .map((s) => programs.find((p) => p.slug === s))
        .filter(Boolean) as Program[],
    [selected]
  );

  const [showFull, setShowFull] = useState(false);

  if (selected.length === 0) return null;

  return (
    <>
      <div className="compare-bar fixed inset-x-0 bottom-0 z-50 border-t border-bone/15 bg-ink pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="public-page-container flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div
            className="flex gap-2 overflow-x-auto py-1 px-1"
            role="group"
            aria-label="Selected programs"
          >
            {selectedPrograms.map((p) => (
              <button
                key={p.slug}
                type="button"
                className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-ember/10 px-3 text-sm text-ember hover:bg-ember/20"
                aria-label={'Remove ' + p.title + ' from comparison'}
                onClick={() => onRemove(p.slug)}
              >
                {p.title}
                <X aria-hidden className="size-4" />
              </button>
            ))}
          </div>
          <div className="flex shrink-0 items-center justify-between gap-3">
            <button
              type="button"
              className="min-h-11 px-3 text-sm text-bone/80 hover:text-bone"
              onClick={onClear}
            >
              Clear
            </button>
            <button
              type="button"
              className="gs-btn"
              onClick={() => setShowFull(true)}
              disabled={selected.length < 2}
            >
              Compare ({selected.length}/3)
            </button>
          </div>
        </div>
      </div>
      {/* Full comparison modal */}
      <Dialog open={showFull} onOpenChange={setShowFull}>
        <DialogContent
          aria-describedby={undefined}
          className="max-w-4xl grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden border-white/10 bg-ink p-0 text-bone"
        >
          <DialogTitle className="flex items-center gap-2 border-b border-white/10 py-4 pl-4 pr-14">
            <ArrowLeftRight className="size-5 shrink-0 text-ember" />
            Program comparison
          </DialogTitle>
          <div
            tabIndex={0}
            role="region"
            aria-label="Compare programs"
            className="min-h-0 overflow-auto overscroll-contain focus-visible:ring-inset focus-visible:ring-2 focus-visible:ring-ember"
          >
            <div className="divide-y divide-bone/15 px-4 sm:hidden">
              {(
                [
                  ['Category', 'category'],
                  ['Level', 'level'],
                  ['Duration', 'duration'],
                  ['Age group', 'ageGroup'],
                  ['Schedule', 'schedule'],
                  ['Benefits', 'benefits'],
                ] as const
              ).map(([label, key]) => (
                <section className="py-5" key={key}>
                  <h3 className="mb-3 font-semibold text-ember">{label}</h3>
                  <dl className="space-y-3 text-sm">
                    {selectedPrograms.map((p) => (
                      <div
                        className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3"
                        key={p.slug}
                      >
                        <dt className="font-medium">{p.title}</dt>
                        <dd className="text-bone/75">
                          {key === 'benefits' ? (
                            <ul className="list-disc space-y-1 pl-3">
                              {p.benefits.map((b) => (
                                <li key={b}>{b}</li>
                              ))}
                            </ul>
                          ) : (
                            p[key]
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}
            </div>
            <table className="hidden w-full text-sm sm:table">
              <caption className="sr-only">
                Program details side by side
              </caption>
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left text-bone/70 font-medium p-4 min-w-[138px]">
                    Feature
                  </th>
                  {selectedPrograms.map((p) => (
                    <th
                      scope="col"
                      key={p.slug}
                      className="text-center px-2 py-4 min-w-[120px]"
                    >
                      <ProgramIcon
                        slug={p.slug}
                        className="mx-auto mb-1 h-10 w-10 text-ember"
                      />
                      <span className="text-white font-bold">{p.title}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <CompareRow
                  label="Category"
                  icon={null}
                  values={selectedPrograms.map((p) => p.category)}
                />
                <CompareRow
                  label="Level"
                  icon={null}
                  values={selectedPrograms.map((p) => p.level)}
                />
                <CompareRow
                  label="Duration"
                  icon={<Clock className="w-4 h-4" />}
                  values={selectedPrograms.map((p) => p.duration)}
                />
                <CompareRow
                  label="Age Group"
                  icon={<Users className="w-4 h-4" />}
                  values={selectedPrograms.map((p) => p.ageGroup)}
                />
                <CompareRow
                  label="Schedule"
                  icon={<CalendarDays className="w-4 h-4" />}
                  values={selectedPrograms.map((p) => p.schedule)}
                />
                <tr className="border-b border-white/5">
                  <th
                    scope="row"
                    className="p-4 text-left text-bone/75 font-medium align-top"
                  >
                    Benefits
                  </th>
                  {selectedPrograms.map((p) => (
                    <td key={p.slug} className="p-4 align-top">
                      <ul className="space-y-1.5">
                        {p.benefits.map((b) => (
                          <li
                            key={b}
                            className="flex items-start gap-1.5 text-gray-300 text-xs"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-ember flex-shrink-0 mt-0.5" />
                            {b}
                          </li>
                        ))}
                      </ul>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function CompareRow({
  label,
  icon,
  values,
}: {
  label: string;
  icon: React.ReactNode;
  values: string[];
}) {
  const allSame = values.every((v) => v === values[0]);
  return (
    <tr className="border-b border-white/5">
      <th scope="row" className="p-4 text-left text-bone/75 font-medium">
        <span className="inline-flex items-center gap-1.5">
          {icon}
          {label}
        </span>
      </th>
      {values.map((v, i) => (
        <td
          key={i}
          className={`p-4 text-center ${allSame ? 'text-bone/75' : 'text-ember font-semibold'}`}
        >
          {v}
        </td>
      ))}
    </tr>
  );
}

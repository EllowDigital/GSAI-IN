import React, { useMemo } from 'react';

export default function StudentSummaryCard({
  programs,
  value,
  onChange,
}: {
  programs: Map<string, string[]>;
  value: string;
  onChange: (value: string) => void;
}) {
  const counts = useMemo(() => {
    const totals = new Map<string, number>();
    programs.forEach((names) => {
      for (const program of new Set(names)) {
        totals.set(program, (totals.get(program) ?? 0) + 1);
      }
    });
    return [...totals].sort(([a], [b]) => a.localeCompare(b));
  }, [programs]);

  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label="Filter by program"
      className="h-10 w-full min-w-0 truncate rounded-md border border-input bg-background px-3 text-sm sm:w-48"
    >
      <option value="">All programs ({programs.size})</option>
      {counts.map(([name, count]) => (
        <option key={name} value={name}>
          {name} ({count})
        </option>
      ))}
    </select>
  );
}

import React from 'react';
import { Award } from 'lucide-react';

const BELT_COLORS: Record<string, string> = {
  white: 'bg-muted text-foreground border-border',
  yellow:
    'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 border-yellow-400/50',
  orange:
    'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300 border-orange-400/50',
  green:
    'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 border-green-400/50',
  blue: 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 border-blue-400/50',
  brown: 'bg-amber-700 text-white border-amber-800',
  black: 'bg-foreground text-background border-foreground',
};

function getBeltColorClass(color: string): string {
  return (
    BELT_COLORS[color.toLowerCase()] ||
    'bg-muted text-muted-foreground border-border'
  );
}

export default function StudentBelt({ color }: { color?: string }) {
  if (!color) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${getBeltColorClass(color)}`}
    >
      <Award className="h-3 w-3 shrink-0" />
      {color}
    </span>
  );
}

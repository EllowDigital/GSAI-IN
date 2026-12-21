import React from 'react';
import { LayoutGrid, List, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

type View = 'cards' | 'table';

interface Props {
  name: string;
  query: string;
  onQueryChange: (query: string) => void;
  view: View;
  onViewChange: (view: View) => void;
  count: number;
  loading: boolean;
  filters: { value: string; label: string; count: number }[];
  selected: string;
  onSelect: (value: string) => void;
  reset?: () => void;
  children?: React.ReactNode;
}

export function ScheduleToolbar({
  name,
  query,
  onQueryChange,
  view,
  onViewChange,
  count,
  loading,
  filters,
  selected,
  onSelect,
  reset,
  children,
}: Props) {
  return (
    <div className="admin-panel space-y-3 p-3 sm:p-4">
      <div className="flex flex-wrap gap-2 sm:gap-3">
        <div className="relative min-w-0 basis-full sm:flex-1">
          <Search
            aria-hidden
            className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            placeholder={`Search ${name} or locations`}
            aria-label={`Search ${name} or locations`}
            className="pl-9"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
          />
        </div>
        {children}
        <div
          className="flex rounded-lg border bg-muted/50 p-0.5"
          role="group"
          aria-label="Layout"
        >
          {(['cards', 'table'] as const).map((mode) => {
            const Icon = mode === 'cards' ? LayoutGrid : List;
            const label = mode === 'cards' ? 'Card view' : 'Table view';
            return (
              <Button
                key={mode}
                variant="ghost"
                size="icon"
                className={cn(
                  'h-9 w-10 text-muted-foreground',
                  mode === view && 'bg-card text-primary shadow-sm'
                )}
                onClick={() => onViewChange(mode)}
                aria-label={label}
                title={label}
                aria-pressed={mode === view}
              >
                <Icon />
              </Button>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label={`Filter ${name}`}
        >
          {filters.map(({ value, label, count }) => (
            <button
              key={value}
              type="button"
              aria-pressed={selected === value}
              onClick={() => onSelect(value)}
              className={cn(
                'flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium transition-colors sm:px-3',
                selected === value
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {label}
              <span className="text-xs tabular-nums">
                {loading ? '…' : count}
              </span>
            </button>
          ))}
        </div>
        {reset && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span role="status">
              {count} {count === 1 ? 'result' : 'results'}
            </span>
            <Button
              size="sm"
              variant="ghost"
              className="text-primary"
              onClick={reset}
            >
              <X />
              Clear filters
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

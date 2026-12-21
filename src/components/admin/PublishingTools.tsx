import React from 'react';
import {
  Download,
  LayoutGrid,
  List,
  Search,
  X,
  RefreshCw,
  TriangleAlert,
  SearchX,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type View = 'cards' | 'table';

interface PublishingToolsProps {
  search: string;
  onSearch: (value: string) => void;
  placeholder: string;
  count: number;
  total: number;
  noun: string;
  onReset?: () => void;
  layout?: { view: View; onChange: (view: View) => void; onExport: () => void };
  children?: React.ReactNode;
  summary?: React.ReactNode;
}

export function PublishingTools({
  search,
  onSearch,
  placeholder,
  count,
  total,
  noun,
  onReset,
  layout,
  children,
  summary,
}: PublishingToolsProps) {
  return (
    <div className="admin-panel">
      <div className="flex flex-wrap items-center gap-2 p-3 sm:p-4">
        <div className="relative min-w-0 basis-full sm:flex-[1_1_14rem]">
          <Search className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label={placeholder}
            placeholder={placeholder}
            className="h-10 rounded-lg pl-9"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
          />
        </div>
        {children}
        {layout && (
          <div className="flex w-full items-center justify-between gap-2 sm:ml-auto sm:w-auto">
            <Button
              variant="outline"
              className="px-3"
              disabled={!count}
              onClick={layout.onExport}
            >
              <Download /> Export CSV
            </Button>
            <div
              role="group"
              aria-label="Display format"
              className="inline-flex rounded-lg border bg-muted/60 p-0.5"
            >
              {(['cards', 'table'] as const).map((view) => {
                const label = view === 'cards' ? 'Card view' : 'Table view';
                return (
                  <Button
                    key={view}
                    size="icon"
                    variant="ghost"
                    className="h-9 w-10 rounded-md aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-sm"
                    aria-label={label}
                    title={label}
                    aria-pressed={layout.view === view}
                    onClick={() => layout.onChange(view)}
                  >
                    {view === 'cards' ? <LayoutGrid /> : <List />}
                  </Button>
                );
              })}
            </div>
          </div>
        )}
      </div>
      <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/70 px-3 py-1.5 text-xs text-muted-foreground sm:px-4 sm:text-sm">
        <span role="status" className="tabular-nums">
          {count === total ? total : count + ' of ' + total} {noun}
        </span>
        {summary}
        {onReset && (
          <button
            type="button"
            className="ml-auto inline-flex min-h-9 items-center gap-1 rounded-md px-1 font-medium text-primary hover:underline"
            onClick={onReset}
          >
            <X className="h-3.5 w-3.5" /> Clear filters
          </button>
        )}
      </div>
    </div>
  );
}

export function PublishingStatus({
  loading,
  error,
  retry,
  empty,
  filtered,
  noun,
}: {
  loading: boolean;
  error: unknown;
  retry: () => void;
  empty: boolean;
  filtered: boolean;
  noun: string;
}) {
  if (!loading && !error && !empty) return null;
  return (
    <div
      role="status"
      className="admin-panel flex flex-col items-center gap-3 px-4 py-10 text-center text-sm text-muted-foreground"
    >
      {loading ? (
        <>
          <Loader2 className="h-6 w-6 animate-spin text-primary" /> Loading{' '}
          {noun}…
        </>
      ) : error ? (
        <>
          <TriangleAlert className="h-6 w-6 text-amber-600" /> Couldn’t refresh{' '}
          {noun}.
          <Button variant="outline" onClick={retry}>
            <RefreshCw />
            Try again
          </Button>
        </>
      ) : (
        <>
          <SearchX className="h-6 w-6" />
          {filtered
            ? 'No ' + noun + ' match your filters.'
            : 'No ' + noun + ' yet.'}
        </>
      )}
    </div>
  );
}

export function ArticleActions({
  title,
  onEdit,
  onDelete,
  deleting,
}: {
  title: string;
  onEdit: () => void;
  onDelete: () => void;
  deleting: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <Button
        variant="outline"
        onClick={onEdit}
        className="flex-1 px-3"
        aria-label={'Edit ' + title}
        disabled={deleting}
      >
        Edit
      </Button>
      <Button
        variant="outline"
        onClick={onDelete}
        aria-label={'Delete ' + title}
        disabled={deleting}
        className="px-3 text-red-700 hover:bg-red-50 hover:text-red-800"
      >
        {deleting ? 'Deleting…' : 'Delete'}
      </Button>
    </div>
  );
}

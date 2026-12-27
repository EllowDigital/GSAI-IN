import type { ReactNode } from 'react';
import { LayoutGrid, Table2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

type View = 'cards' | 'table';

export function AdminViewToggle({
  view,
  onChange,
}: {
  view: View;
  onChange: (view: View) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Display format"
      className="inline-flex shrink-0 rounded-lg border bg-muted/60 p-0.5"
    >
      {(['cards', 'table'] as const).map((mode) => {
        const label = mode === 'cards' ? 'Card view' : 'Table view';
        return (
          <Button
            key={mode}
            type="button"
            size="icon"
            variant="ghost"
            className="h-10 w-11 rounded-md text-muted-foreground aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-sm sm:h-9 sm:w-10"
            aria-label={label}
            title={label}
            aria-pressed={view === mode}
            onClick={() => onChange(mode)}
          >
            {mode === 'cards' ? <LayoutGrid /> : <Table2 />}
          </Button>
        );
      })}
    </div>
  );
}

export function AdminRecordsSkeleton({
  view,
  label,
}: {
  view: View;
  label: string;
}) {
  return (
    <div
      role="status"
      aria-label={'Loading ' + label}
      className={
        view === 'cards'
          ? 'grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,20rem),1fr))]'
          : 'admin-panel divide-y'
      }
    >
      {Array.from({ length: view === 'cards' ? 3 : 4 }, (_, i) => (
        <div
          key={i}
          className={cn(
            'flex min-w-0 gap-3 p-4',
            view === 'cards' ? 'admin-panel flex-col' : 'items-center'
          )}
        >
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-3/4" />
            {view === 'cards' && <Skeleton className="h-3 w-2/3" />}
          </div>
          <Skeleton className="h-9 w-24" />
        </div>
      ))}
    </div>
  );
}

// Both layouts share the same record actions. Small screens keep the table's
// row order but stack its cells, so buttons never require horizontal scrolling.
export function AdminRecords({
  view,
  label,
  columns,
  children,
  embedded,
}: {
  view: View;
  label: string;
  columns: [string, string, string];
  children: ReactNode;
  embedded?: boolean;
}) {
  if (view === 'cards')
    return (
      <div
        className={cn(
          'grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,20rem),1fr))]',
          embedded && 'bg-muted/40 p-3 sm:p-4'
        )}
      >
        {children}
      </div>
    );
  return (
    <div
      className={cn('overflow-hidden rounded-xl', !embedded && 'admin-panel')}
    >
      <table
        className="w-full table-fixed text-left text-sm max-md:block"
        aria-label={label}
      >
        <thead className="bg-muted/60 text-muted-foreground max-md:sr-only">
          <tr>
            {columns.map((column) => (
              <th scope="col" key={column} className="px-4 py-3 font-medium">
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y max-md:block">{children}</tbody>
      </table>
    </div>
  );
}

export function AdminRecord({
  view,
  heading,
  detail,
  actions,
}: {
  view: View;
  heading: ReactNode;
  detail: ReactNode;
  actions: ReactNode;
}) {
  if (view === 'cards')
    return (
      <article className="admin-record admin-panel flex flex-col gap-3 p-4 [overflow-wrap:anywhere] sm:p-5">
        {heading}
        {detail}
        <div className="mt-auto border-t pt-3">{actions}</div>
      </article>
    );
  return (
    <tr className="admin-record transition-colors [overflow-wrap:anywhere] hover:bg-muted/25 max-md:grid max-md:gap-2 max-md:p-3">
      <td className="min-w-0 md:p-4">{heading}</td>
      <td className="min-w-0 md:p-4">{detail}</td>
      <td className="min-w-0 md:p-4">{actions}</td>
    </tr>
  );
}

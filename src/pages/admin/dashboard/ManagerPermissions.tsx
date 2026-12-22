import { Check, Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { permissionGroups } from '@/services/supabase/cms';

type PermissionEditorProps = {
  selected: string[];
  inherited?: Set<string>;
  onChange: (permissions: string[]) => void;
};

export function ManagerPermissions({
  selected,
  inherited,
  onChange,
}: PermissionEditorProps) {
  function toggle(module: string, action: string) {
    const key = module + '.' + action;
    const next = new Set(selected);
    if (!next.has(key)) {
      // Keep direct grants valid even if an inherited role is later removed.
      next.add(module + '.read');
      next.add(key);
    } else if (action === 'read') {
      selected.forEach((value) => {
        if (value.startsWith(module + '.')) next.delete(value);
      });
    } else {
      next.delete(key);
    }
    onChange([...next]);
  }

  return (
    <section aria-labelledby="permission-heading">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <h3 id="permission-heading" className="font-semibold">
          {inherited ? 'Direct permissions' : 'Role permissions'}
        </h3>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={!selected.length}
          onClick={() => onChange([])}
        >
          Clear selection
        </Button>
      </div>
      <p className="mb-3 mt-1 text-sm text-muted-foreground">
        Turning off Read clears the other selections in that section.
        {inherited &&
          ' Checked permissions stay with this user when roles change.'}
      </p>
      {!!inherited?.size && (
        <p className="mb-3 flex items-center gap-2 text-sm text-accent-foreground">
          <span className="size-2 shrink-0 rounded-full bg-primary" />
          Blue dots mark access already granted by a role.
        </p>
      )}
      <div className="divide-y rounded-xl border">
        {permissionGroups.map(({ module, label, actions }) => (
          <div
            key={module}
            role="group"
            aria-label={label}
            className="grid items-center gap-2 p-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:px-4"
          >
            <span className="text-sm font-medium">{label}</span>
            <div className="grid grid-cols-4 gap-1">
              {actions.map((action) => {
                const key = module + '.' + action;
                const checked = selected.includes(key);
                const fromRole = inherited?.has(key);
                const name = action.charAt(0).toUpperCase() + action.slice(1);
                return (
                  <button
                    key={action}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    aria-label={
                      label +
                      ' ' +
                      name +
                      (fromRole ? ' (also granted by a role)' : '')
                    }
                    className={cn(
                      'relative flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-row',
                      checked
                        ? 'bg-accent text-accent-foreground'
                        : 'text-muted-foreground hover:bg-muted'
                    )}
                    onClick={() => toggle(module, action)}
                  >
                    <span
                      className={cn(
                        'grid size-4 shrink-0 place-items-center rounded border',
                        checked
                          ? 'border-primary bg-primary text-white'
                          : 'border-slate-400'
                      )}
                    >
                      {checked && <Check className="size-3.5" aria-hidden />}
                    </span>
                    {name}
                    {fromRole && (
                      <span className="absolute right-1 top-1 size-1.5 rounded-full bg-primary" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ManagerPermissionReview({
  previous,
  next,
}: {
  previous: Set<string>;
  next: Set<string>;
}) {
  return (
    <section className="space-y-3" aria-labelledby="review-heading">
      <h3 id="review-heading" className="font-semibold">
        Effective permissions
      </h3>
      {!next.size && <p className="text-sm">No CMS permissions will remain.</p>}
      <dl className="divide-y rounded-xl border bg-card px-3 text-sm">
        {permissionGroups.map(({ module, label, actions }) => {
          const relevant = actions.filter((action) => {
            const key = module + '.' + action;
            return previous.has(key) || next.has(key);
          });
          if (!relevant.length) return null;
          return (
            <div
              key={module}
              className="grid items-center gap-1.5 py-3 sm:grid-cols-[1fr_2fr]"
            >
              <dt className="font-medium">{label}</dt>
              <dd className="flex flex-wrap gap-1.5">
                {relevant.map((action) => {
                  const key = module + '.' + action;
                  const added = !previous.has(key);
                  const removed = !next.has(key);
                  return (
                    <span
                      key={key}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium',
                        removed
                          ? 'bg-red-50 text-red-800'
                          : added
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-muted'
                      )}
                    >
                      {removed && (
                        <>
                          <Minus className="size-3" aria-hidden />
                          <span className="sr-only">Removing </span>
                        </>
                      )}
                      {added && (
                        <>
                          <Plus className="size-3" aria-hidden />
                          <span className="sr-only">Adding </span>
                        </>
                      )}
                      <span
                        className={cn('capitalize', removed && 'line-through')}
                      >
                        {action}
                      </span>
                    </span>
                  );
                })}
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

import type { ReactNode } from 'react';

type AdminPageHeaderProps = {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
};

export function AdminPageHeader({
  title,
  description,
  actions,
}: AdminPageHeaderProps) {
  return (
    <header className="admin-page-heading">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold leading-tight tracking-tight sm:text-[1.75rem]">
          {title}
        </h1>
        {description && (
          <div className="mt-1 text-sm text-muted-foreground">
            {description}
          </div>
        )}
      </div>
      {actions && <div className="admin-page-actions">{actions}</div>}
    </header>
  );
}

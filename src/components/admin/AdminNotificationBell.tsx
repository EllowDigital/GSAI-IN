import { useState } from 'react';
import { Bell, ChevronRight, Loader2, AlertCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { useAdminCounts } from '@/hooks/useAdminCounts';
import { adminShortcuts } from '@/pages/admin/navigation';

export default function AdminNotificationBell() {
  const [open, setOpen] = useState(false);
  const { data, isLoading, isError, refetch } = useAdminCounts();
  const total = (data?.pendingEnrollments ?? 0) + (data?.unpaidFees ?? 0);
  const tasks = [
    { ...adminShortcuts[0], count: data?.pendingEnrollments },
    { ...adminShortcuts[1], count: data?.unpaidFees },
  ];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          title="Notifications"
          aria-label={
            isError
              ? 'Notifications unavailable'
              : 'Notifications, ' + total + ' pending'
          }
          className="admin-icon-button relative inline-flex"
        >
          {isLoading ? (
            <Loader2 className="animate-spin" />
          ) : isError ? (
            <AlertCircle className="text-destructive" />
          ) : (
            <Bell />
          )}
          {total > 0 && !isError && (
            <span className="absolute right-0.5 top-0.5 min-w-4 rounded-full border-2 border-white bg-destructive px-1 text-[10px] font-bold text-white">
              {total > 99 ? '99+' : total}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={6}
        collisionPadding={12}
        className="max-h-[var(--radix-popover-content-available-height)] w-[min(20rem,90vw)] overflow-auto rounded-xl p-2"
      >
        <h2 className="border-b px-2 pb-3 pt-2 text-sm font-semibold">
          Needs attention
        </h2>
        {isError ? (
          <button
            className="p-3 text-sm text-primary"
            onClick={() => void refetch()}
          >
            Couldn’t load notifications. Retry
          </button>
        ) : isLoading ? (
          <p className="p-3 text-sm" role="status">
            Checking…
          </p>
        ) : (
          tasks.map(({ url, title, icon: Icon, count }) => (
            <Link
              to={url}
              key={url}
              onClick={() => setOpen(false)}
              className="flex min-h-12 items-center gap-2 rounded-lg px-2 text-sm hover:bg-muted"
            >
              <Icon className="h-4 w-4 text-muted-foreground" /> {title}
              <span className="ml-auto font-semibold">{count}</span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          ))
        )}
        {data && !isError && !total && (
          <p className="px-2 pb-2 text-sm text-emerald-700">
            You’re all caught up.
          </p>
        )}
      </PopoverContent>
    </Popover>
  );
}

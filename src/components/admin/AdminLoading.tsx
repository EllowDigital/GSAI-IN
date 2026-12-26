import { Skeleton } from '@/components/ui/skeleton';

export default function AdminLoading({
  label = 'Loading workspace',
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-label={label}
      className="mx-auto w-full max-w-[1600px] space-y-6 p-5 sm:p-8"
    >
      <Skeleton className="h-8 w-2/5 max-w-72 bg-slate-200" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-28 rounded-xl bg-slate-200/70" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-xl bg-slate-200/70" />
    </div>
  );
}

import { useIsFetching } from '@tanstack/react-query';

// Keep the current screen interactive during background refreshes.
export function QueryActivity() {
  const fetching = useIsFetching({
    predicate: (query) =>
      query.state.data !== undefined &&
      query.queryKey[0] !== 'device-notifications',
  });
  return fetching ? (
    <div
      role="status"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-0.5 bg-primary/20"
    >
      <span className="sr-only">Refreshing data</span>
      <div className="h-full bg-primary motion-safe:animate-pulse" />
    </div>
  ) : null;
}

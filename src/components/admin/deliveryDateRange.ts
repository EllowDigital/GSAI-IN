import { addDays, isValid, parseISO } from 'date-fns';

// The table displays local time. Use the next local midnight as the exclusive
// end, including on daylight saving changes and for sub-millisecond timestamps.
export function deliveryDateRange(from: string, to: string) {
  const start = from ? parseISO(from) : null;
  const end = to ? parseISO(to) : null;
  if (
    (start && !isValid(start)) ||
    (end && !isValid(end)) ||
    (start && end && start > end)
  ) {
    return null;
  }
  return {
    start: start?.toISOString(),
    before: end ? addDays(end, 1).toISOString() : undefined,
  };
}

// Academy dates are calendar days in Lucknow, including when a visitor is abroad.
const date = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
function parse(value?: string | null) {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? parsed : null;
}
export function publicDate(value?: string | null) {
  const parsed = parse(value);
  return parsed ? date.format(parsed) : 'Date to be confirmed';
}
export function eventDates(
  from?: string | null,
  to?: string | null,
  fallback?: string | null
) {
  const start = parse(from) ?? parse(fallback);
  const end = parse(to);
  if (start && end && end > start && date.format(start) !== date.format(end)) {
    return {
      display:
        date.formatRange?.(start, end) ??
        date.format(start) + ' – ' + date.format(end),
      isMultiDay: true,
    };
  }
  return {
    display: start ? date.format(start) : 'Date to be confirmed',
    isMultiDay: false,
  };
}

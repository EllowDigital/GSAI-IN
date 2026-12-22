import { addDays, endOfDay, format, isValid, parseISO } from 'date-fns';

// Native date inputs and PostgreSQL DATE columns represent calendar days.
// Only convert to UTC at a timestamp column boundary.
export function dateInputValue(value: Date | string = new Date()) {
  const day = typeof value === 'string' ? parseISO(value) : value;
  return isValid(day) ? format(day, 'yyyy-MM-dd') : '';
}

export function isCalendarDate(value: string) {
  return /^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value) && isValid(parseISO(value));
}

export function isDateRangeValid(start: string, end: string) {
  return (
    (!start || isCalendarDate(start)) &&
    (!end || isCalendarDate(end)) &&
    (!start || !end || start <= end)
  );
}

export function displayDate(value: string | null, pattern = 'd MMM yyyy') {
  const parsed = value && parseISO(value);
  return parsed && isValid(parsed) ? format(parsed, pattern) : '—';
}

export function dateInputTimestamp(
  day: string,
  boundary: 'start' | 'end' | 'next',
  original?: string | null
) {
  if (!day) return null;
  if (!isCalendarDate(day)) throw new RangeError('Choose a valid date.');
  // Editing other fields must never change the original time of day.
  if (original && dateInputValue(original) === day) return original;
  const date = parseISO(day);
  if (boundary === 'next') return addDays(date, 1).toISOString();
  if (boundary === 'end') return endOfDay(date).toISOString();
  return date.toISOString();
}

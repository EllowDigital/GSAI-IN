import { addDays, differenceInCalendarDays, parseISO } from 'date-fns';
import { dateInputValue } from './adminDates';

// The events table has no separate time or discipline columns. Use readable
// lines so the same details appear in event pages and exam notifications.
export function examDescription(
  time: string,
  discipline: string,
  notes: string
) {
  const lines = [
    time && 'Belt exam time: ' + time,
    discipline.trim() && 'Belt exam discipline: ' + discipline.trim(),
  ].filter(Boolean);
  if (!lines.length) return notes;
  return lines.join('\n') + (notes ? '\n\n' + notes : '');
}

export function examDetails(description: string | null) {
  const text = description ?? '';
  const [header] = text.split(/\r?\n\r?\n/, 1);
  const parts = header.match(
    /^(?:Belt exam time: ((?:[01]\d|2[0-3]):[0-5]\d))?(?:\r?\n)?(?:Belt exam discipline: ([^\r\n]+))?$/
  );
  if (!parts || !(parts[1] || parts[2]))
    return { time: '', discipline: '', description: text };
  return {
    time: parts[1] ?? '',
    discipline: parts[2] ?? '',
    description: text.slice(header.length).replace(/^\r?\n\r?\n/, ''),
  };
}

export function rescheduledEnd(
  start: string,
  end: string | null,
  newStart: string
) {
  if (!end) return null;
  const duration = differenceInCalendarDays(parseISO(end), parseISO(start));
  return dateInputValue(addDays(parseISO(newStart), Math.max(0, duration)));
}

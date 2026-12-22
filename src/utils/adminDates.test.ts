import { describe, expect, it } from 'vitest';
import {
  dateInputTimestamp,
  dateInputValue,
  displayDate,
  isCalendarDate,
  isDateRangeValid,
} from './adminDates';

describe('Admin calendar dates', () => {
  it('uses the local calendar day even on either side of UTC midnight', () => {
    expect(dateInputValue(new Date(2026, 0, 1, 0, 1))).toBe('2026-01-01');
    expect(dateInputValue(new Date(2026, 0, 1, 23, 59))).toBe('2026-01-01');
    expect(displayDate('2026-01-01')).toBe('1 Jan 2026');
    expect(dateInputValue('2024-02-29')).toBe('2024-02-29');
  });

  it('validates date input and filter ranges without accepting rolled-over days', () => {
    for (const day of [
      '2025-02-29',
      '2026-04-31',
      '0000-01-01',
      '2026-1-1',
      '',
      'bad',
    ]) {
      expect(isCalendarDate(day)).toBe(false);
    }
    expect(isDateRangeValid('2024-02-29', '2024-02-29')).toBe(true);
    expect(isDateRangeValid('2024-02-29', '')).toBe(true);
    expect(isDateRangeValid('2026-01-01', '2025-12-31')).toBe(false);
    expect(isDateRangeValid('', '2026-02-30')).toBe(false);
    expect(displayDate('bad')).toBe('—');
  });

  it('uses local calendar boundaries and an exclusive next-day filter', () => {
    const day = '2026-03-08';
    expect(dateInputTimestamp(day, 'start')).toBe(
      new Date(2026, 2, 8).toISOString()
    );
    expect(dateInputTimestamp(day, 'end')).toBe(
      new Date(2026, 2, 8, 23, 59, 59, 999).toISOString()
    );
    expect(dateInputTimestamp(day, 'next')).toBe(
      new Date(2026, 2, 9).toISOString()
    );
    expect(dateInputTimestamp('', 'end')).toBeNull();
  });

  it('preserves the exact original timestamp if the calendar field did not change', () => {
    const original = '2026-02-01T02:12:30.894560+05:30';
    expect(
      dateInputTimestamp(dateInputValue(original), 'start', original)
    ).toBe(original);
    expect(dateInputTimestamp(dateInputValue(original), 'end', original)).toBe(
      original
    );
  });
});

import { describe, expect, it } from 'vitest';
import { programs } from '@/constants/programsData';
import {
  batchChoices,
  batchSummary,
  batchTime,
  programSchedules,
} from './batchTimings';

describe('Student batch timings', () => {
  it('uses the same schedules as the Programs pages', () => {
    expect(programSchedules).toEqual(
      Object.fromEntries(programs.map((p) => [p.title, p.schedule]))
    );
  });
  it('offers morning, evening or both when the website lists both', () => {
    expect(batchChoices('Karate')).toEqual(['morning', 'evening', 'both']);
    expect(batchTime('Karate', 'morning')).toBe('6:00 AM');
    expect(batchTime('Karate', 'evening')).toBe('5:00 PM');
    expect(batchTime('karate', 'both')).toBe('6:00 AM & 5:00 PM');
  });
  it('offers only the evening batch for evening-only programmes', () => {
    expect(batchChoices('Grappling')).toEqual(['evening']);
    expect(batchChoices('MMA')).toEqual(['evening']);
  });
  it('keeps every choice when no times are published', () => {
    expect(batchChoices('Self Defense')).toEqual([
      'morning',
      'evening',
      'both',
    ]);
    expect(batchChoices('Unknown art')).toEqual(['morning', 'evening', 'both']);
    expect(batchSummary('Unknown art', 'morning')).toBe('Morning batch');
  });
  it('describes a batch with its days and time', () => {
    expect(batchSummary('Kickboxing', 'both')).toBe(
      'Morning and evening batches · Mon–Sat · 7:00 AM & 6:00 PM'
    );
    expect(batchSummary('Boxing', 'unassigned')).toBe('Not set');
  });
});

import {
  ageLabel,
  academyBatchSummary,
  batchesForProgram,
  clockLabel,
  daysFromLabel,
  daysLabel,
  studentTiming,
} from './batchTimings';
import { batchFormError } from '@/components/admin/batches/batchForm';

describe('Academy batch manager', () => {
  const kids = {
    id: 'kids',
    name: 'Kids morning',
    program_name: 'Karate',
    min_age: 5,
    max_age: 12,
    days: 'Mon / Wed / Fri',
    start_time: '06:00:00',
    end_time: '07:00:00',
    note: null,
    is_active: true,
    display_order: 0,
  };
  const open = { ...kids, id: 'open', name: 'Open mat', program_name: null };
  const off = { ...kids, id: 'off', is_active: false };

  it('writes times, days and ages the way the website does', () => {
    expect(clockLabel('06:00:00')).toBe('6:00 AM');
    expect(clockLabel('17:30')).toBe('5:30 PM');
    expect(clockLabel('12:00')).toBe('12:00 PM');
    expect(daysLabel(['Fri', 'Mon', 'Wed'])).toBe('Mon / Wed / Fri');
    expect(daysLabel(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'])).toBe(
      'Mon–Sat'
    );
    expect(daysFromLabel('Mon–Sat')).toHaveLength(6);
    expect(daysFromLabel('Mon / Wed / Fri')).toEqual(['Mon', 'Wed', 'Fri']);
    expect(ageLabel(5, 12)).toBe('Ages 5–12');
    expect(ageLabel(13, null)).toBe('Ages 13+');
    expect(ageLabel(null, null)).toBe('All ages');
    expect(academyBatchSummary(kids)).toBe(
      'Kids morning · Mon / Wed / Fri · 6:00 AM – 7:00 AM'
    );
  });
  it('offers a programme its own active batches and the all-programme ones', () => {
    const all = [kids, open, off];
    expect(batchesForProgram(all, 'karate').map((b) => b.id)).toEqual([
      'kids',
      'open',
    ]);
    expect(batchesForProgram(all, 'Boxing').map((b) => b.id)).toEqual(['open']);
  });
  it('puts a typed timing above the academy batch, and that above the website batch', () => {
    const row = {
      program_name: 'Karate',
      batch: 'morning',
      academy_batch_id: 'kids',
      custom_timing: ' Sat & Sun · 8:00 AM ',
    };
    expect(studentTiming(row, [kids]).summary).toBe('Sat & Sun · 8:00 AM');
    expect(studentTiming({ ...row, custom_timing: '' }, [kids]).summary).toBe(
      'Kids morning · Mon / Wed / Fri · 6:00 AM – 7:00 AM'
    );
    expect(
      studentTiming({ ...row, custom_timing: null, academy_batch_id: null })
        .summary
    ).toBe('Morning batch · Mon / Wed / Fri · 6:00 AM');
    expect(
      studentTiming({ program_name: 'Karate', batch: 'unassigned' }).source
    ).toBe('none');
  });
  it('refuses a batch without a name, days or a valid time and age range', () => {
    const form = {
      name: 'Kids',
      program: 'all',
      days: ['Mon'],
      start: '06:00',
      end: '07:00',
      minAge: '5',
      maxAge: '12',
      note: '',
      active: true,
    };
    expect(batchFormError(form)).toBeNull();
    expect(batchFormError({ ...form, name: ' ' })).toMatch(/name/);
    expect(batchFormError({ ...form, days: [] })).toMatch(/day/);
    expect(batchFormError({ ...form, end: '05:00' })).toMatch(/end time/);
    expect(batchFormError({ ...form, minAge: '13' })).toMatch(/youngest/i);
  });
});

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

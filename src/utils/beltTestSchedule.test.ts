import { describe, expect, it } from 'vitest';
import {
  examDescription,
  examDetails,
  rescheduledEnd,
} from './beltTestSchedule';

describe('Belt test schedules', () => {
  it('preserves notes and optional time and discipline across edits', () => {
    const description = 'Bring a belt.\n\nMeet by the main entrance.';
    for (const time of ['', '00:00', '10:30']) {
      for (const discipline of ['', 'Karate']) {
        expect(
          examDetails(examDescription(time, discipline, description))
        ).toEqual({
          time,
          discipline,
          description,
        });
      }
    }
    expect(examDetails('Time: 10:00\nDiscipline: Karate').description).toBe(
      'Time: 10:00\nDiscipline: Karate'
    );
  });

  it('moves an existing event without collapsing the exam date range', () => {
    expect(rescheduledEnd('2026-03-08', '2026-03-10', '2026-12-31')).toBe(
      '2027-01-02'
    );
    expect(rescheduledEnd('2026-03-08', null, '2026-12-31')).toBeNull();
  });
});

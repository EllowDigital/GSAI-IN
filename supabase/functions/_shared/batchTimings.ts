// Shared by the admin student form, the student portal and the Edge mailer.
// Schedules mirror src/constants/programsData.ts; parity is covered by a test.
export const programSchedules: Record<string, string> = {
  Karate: 'Mon / Wed / Fri — 6:00 AM & 5:00 PM batches',
  Taekwondo: 'Mon / Wed / Fri — 6:30 AM & 4:30 PM batches',
  Boxing: 'Tue / Thu / Sat — 6:00 AM & 5:30 PM batches',
  Kickboxing: 'Mon–Sat — 7:00 AM & 6:00 PM batches',
  Grappling: 'Tue / Thu / Sat — 5:00 PM batch',
  MMA: 'Mon / Wed / Fri / Sat — 6:00 PM batch',
  Kalaripayattu: 'Mon / Wed / Fri — 5:30 AM & 4:00 PM batches',
  'Self-Defense': 'Mon–Sat — Special weekend workshops available',
  'Fat Loss': 'Mon–Sat — 6:00 AM & 7:00 PM batches',
};

export const BATCHES = ['unassigned', 'morning', 'evening', 'both'] as const;
export type Batch = (typeof BATCHES)[number];

export const batchLabels: Record<Batch, { en: string; hi: string }> = {
  unassigned: { en: 'Not set', hi: 'निर्धारित नहीं' },
  morning: { en: 'Morning batch', hi: 'सुबह का बैच' },
  evening: { en: 'Evening batch', hi: 'शाम का बैच' },
  both: { en: 'Morning and evening batches', hi: 'सुबह और शाम दोनों बैच' },
};

export function isBatch(value: unknown): value is Batch {
  return BATCHES.includes(value as Batch);
}

const plain = (name?: string | null) =>
  (name || '').toLowerCase().replace(/[^a-z0-9]/g, '');

export type ProgramTimings = {
  known: boolean;
  days: string;
  morning?: string;
  evening?: string;
};

// The website lists each programme as "<days> — <times>"; AM is the morning
// batch and PM the evening batch.
export function programTimings(programName?: string | null): ProgramTimings {
  const wanted = plain(programName);
  const schedule = Object.entries(programSchedules).find(
    ([title]) => plain(title) === wanted
  )?.[1];
  if (!wanted || !schedule) return { known: false, days: '' };
  const times = schedule.match(/\d{1,2}:\d{2} (?:AM|PM)/g) ?? [];
  return {
    known: true,
    days: schedule.split(' — ')[0].trim(),
    morning: times.find((t) => t.endsWith('AM')),
    evening: times.find((t) => t.endsWith('PM')),
  };
}

// Offer only the batches the website lists for the programme. Programmes
// without published times keep every choice, confirmed by the academy.
export function batchChoices(programName?: string | null): Batch[] {
  const { morning, evening } = programTimings(programName);
  if (morning && evening) return ['morning', 'evening', 'both'];
  if (morning) return ['morning'];
  if (evening) return ['evening'];
  return ['morning', 'evening', 'both'];
}

export function batchTime(programName: string, batch: Batch): string {
  const { morning, evening } = programTimings(programName);
  if (batch === 'morning') return morning ?? '';
  if (batch === 'evening') return evening ?? '';
  if (batch === 'both') return [morning, evening].filter(Boolean).join(' & ');
  return '';
}

// "Morning batch · Mon / Wed / Fri · 6:00 AM", leaving out what is unknown.
export function batchSummary(
  programName: string,
  batch: Batch,
  language: 'en' | 'hi' = 'en'
): string {
  if (batch === 'unassigned') return batchLabels.unassigned[language];
  return [
    batchLabels[batch][language],
    programTimings(programName).days,
    batchTime(programName, batch),
  ]
    .filter(Boolean)
    .join(' · ');
}

// Academy batches are created by admins in the batch manager: one programme
// or all of them, an optional age range, days and a start and end time.
export type AcademyBatch = {
  id: string;
  name: string;
  program_name: string | null;
  min_age: number | null;
  max_age: number | null;
  days: string;
  start_time: string;
  end_time: string | null;
  note: string | null;
  is_active: boolean;
  display_order: number;
};

export const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// ['Mon','Wed','Fri'] -> "Mon / Wed / Fri"; a run of four or more days
// becomes "Mon–Sat", as the website writes it.
export function daysLabel(days: string[]): string {
  const picked = WEEK_DAYS.filter((day) => days.includes(day));
  if (picked.length === 7) return 'Every day';
  const first = WEEK_DAYS.indexOf(picked[0]);
  const isRun = picked.every((day, i) => WEEK_DAYS.indexOf(day) === first + i);
  if (picked.length >= 4 && isRun)
    return picked[0] + '–' + picked[picked.length - 1];
  return picked.join(' / ');
}

export function daysFromLabel(label: string): string[] {
  if (label === 'Every day') return [...WEEK_DAYS];
  const run = label.match(/^(\w{3})–(\w{3})$/);
  if (run) {
    const from = WEEK_DAYS.indexOf(run[1]);
    const to = WEEK_DAYS.indexOf(run[2]);
    return from >= 0 && to >= from ? WEEK_DAYS.slice(from, to + 1) : [];
  }
  return label.split(' / ').filter((day) => WEEK_DAYS.includes(day));
}

// "06:00:00" -> "6:00 AM"
export function clockLabel(time?: string | null): string {
  const match = /^(\d{1,2}):(\d{2})/.exec(time || '');
  if (!match) return '';
  const hour = Number(match[1]);
  return `${hour % 12 || 12}:${match[2]} ${hour < 12 ? 'AM' : 'PM'}`;
}

export function ageLabel(min?: number | null, max?: number | null): string {
  if (min != null && max != null)
    return min === max ? `Age ${min}` : `Ages ${min}–${max}`;
  if (min != null) return `Ages ${min}+`;
  if (max != null) return `Up to age ${max}`;
  return 'All ages';
}

export function academyBatchTime(
  batch: Pick<AcademyBatch, 'start_time' | 'end_time'>
): string {
  return [clockLabel(batch.start_time), clockLabel(batch.end_time)]
    .filter(Boolean)
    .join(' – ');
}

// "Kids morning · Mon / Wed / Fri · 6:00 AM – 7:00 AM"
export function academyBatchSummary(
  batch: Pick<AcademyBatch, 'name' | 'days' | 'start_time' | 'end_time'>
): string {
  return [batch.name, batch.days, academyBatchTime(batch)]
    .filter(Boolean)
    .join(' · ');
}

// Active batches a programme can use: its own and the all-programme ones.
export function batchesForProgram<
  T extends Pick<AcademyBatch, 'program_name' | 'is_active'>,
>(batches: T[], programName?: string | null): T[] {
  const wanted = plain(programName);
  return batches.filter(
    (batch) =>
      batch.is_active &&
      (!batch.program_name || plain(batch.program_name) === wanted)
  );
}

export type StudentBatchRow = {
  program_name: string;
  batch?: string | null;
  academy_batch_id?: string | null;
  custom_timing?: string | null;
};

export type StudentTiming = {
  source: 'custom' | 'academy' | 'website' | 'none';
  label: string;
  days: string;
  time: string;
  summary: string;
};

// What a student trains at for one programme. A typed custom timing wins,
// then the academy batch they are placed in, then the website batch.
export function studentTiming(
  row: StudentBatchRow,
  academyBatches: Pick<
    AcademyBatch,
    'id' | 'name' | 'days' | 'start_time' | 'end_time'
  >[] = [],
  language: 'en' | 'hi' = 'en'
): StudentTiming {
  const custom = row.custom_timing?.trim();
  if (custom)
    return {
      source: 'custom',
      label: language === 'hi' ? 'विशेष समय' : 'Custom timing',
      days: '',
      time: custom,
      summary: custom,
    };
  const placed = row.academy_batch_id
    ? academyBatches.find((batch) => batch.id === row.academy_batch_id)
    : undefined;
  if (placed)
    return {
      source: 'academy',
      label: placed.name,
      days: placed.days,
      time: academyBatchTime(placed),
      summary: academyBatchSummary(placed),
    };
  const batch: Batch = isBatch(row.batch) ? row.batch : 'unassigned';
  if (batch === 'unassigned')
    return {
      source: 'none',
      label: batchLabels.unassigned[language],
      days: '',
      time: '',
      summary: '',
    };
  return {
    source: 'website',
    label: batchLabels[batch][language],
    days: programTimings(row.program_name).days,
    time: batchTime(row.program_name, batch),
    summary: batchSummary(row.program_name, batch, language),
  };
}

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

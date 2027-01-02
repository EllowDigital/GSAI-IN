export type BatchForm = {
  name: string;
  program: string;
  days: string[];
  start: string;
  end: string;
  minAge: string;
  maxAge: string;
  note: string;
  active: boolean;
};

// The first thing still missing or wrong, or null when the batch can be saved.
export function batchFormError(form: BatchForm): string | null {
  if (!form.name.trim()) return 'Give the batch a name.';
  if (!form.days.length) return 'Choose at least one day.';
  if (!form.start) return 'Set a start time.';
  if (form.end && form.end <= form.start)
    return 'The end time must be after the start time.';
  const min = form.minAge ? Number(form.minAge) : null;
  const max = form.maxAge ? Number(form.maxAge) : null;
  if ((min !== null && min < 3) || (max !== null && max < 3))
    return 'Ages start at 3.';
  if (min !== null && max !== null && min > max)
    return 'The youngest age cannot be above the oldest age.';
  return null;
}

import type { Tables } from '@/services/supabase/types';
import type { FeeRow, FeeStudent } from './FeesCards';
import {
  normalizeProgramName,
  parseProgramNames,
  programKey,
} from '@/utils/studentPrograms';

type StudentProgram = Pick<
  Tables<'student_programs'>,
  'student_id' | 'program_name'
>;
type FeeOverride = Pick<
  Tables<'student_program_fee_overrides'>,
  'student_id' | 'program_name' | 'monthly_fee'
>;
export type ReminderContact = {
  linked_student_id: string;
  student_email: string | null;
  parent_email: string | null;
};

const keyFor = (studentId: string, program: string) =>
  studentId + '::' + programKey(program);

// Keep the same program labels and fee precedence in every layout and in batch creation.
export function buildFeeRows(
  students: FeeStudent[],
  programs: StudentProgram[],
  fees: Tables<'fees'>[],
  overrides: FeeOverride[],
  rates: Record<string, number>,
  contacts: ReminderContact[]
): FeeRow[] {
  const programsByStudent = new Map<string, Map<string, string>>();
  function addProgram(id: string, name: string) {
    const label = normalizeProgramName(name);
    const key = programKey(label);
    if (!key) return;
    const names = programsByStudent.get(id) || new Map<string, string>();
    if (!names.has(key)) names.set(key, label);
    programsByStudent.set(id, names);
  }
  programs.forEach((row) => addProgram(row.student_id, row.program_name));
  const feeByKey = new Map(
    fees.map((row) => [
      keyFor(row.student_id, row.program_name || 'General'),
      row,
    ])
  );
  const overrideByKey = new Map(
    overrides.map((row) => [
      keyFor(row.student_id, row.program_name),
      row.monthly_fee,
    ])
  );
  const emailByStudentId = new Map<string, string>();
  for (const row of contacts) {
    const email = (row.student_email || row.parent_email || '').trim();
    if (
      email &&
      row.linked_student_id &&
      !emailByStudentId.has(row.linked_student_id)
    )
      emailByStudentId.set(row.linked_student_id, email);
  }
  return students.flatMap((student) => {
    parseProgramNames(student.program).forEach((name) =>
      addProgram(student.id, name)
    );
    const names = programsByStudent.get(student.id);
    return (names ? Array.from(names.values()) : ['General']).map(
      (programName) => {
        const rowKey = keyFor(student.id, programName);
        const rate =
          overrideByKey.get(rowKey) ??
          rates[programName] ??
          student.default_monthly_fee ??
          2000;
        const discount = student.discount_percent ?? 0;
        return {
          student,
          fee: feeByKey.get(rowKey) ?? null,
          programName,
          rowKey,
          reminderEmail: emailByStudentId.get(student.id) ?? null,
          expectedMonthlyFee:
            discount > 0 ? Math.round(rate * (1 - discount / 100)) : rate,
        };
      }
    );
  });
}

export function selectedUnpaid(
  rows: FeeRow[],
  selection: Set<string>,
  month: number,
  year: number
) {
  return rows.filter(
    ({ fee, rowKey }) =>
      selection.has(rowKey) &&
      (!fee ||
        (fee.status !== 'paid' && fee.month === month && fee.year === year))
  );
}

export function newFeeRecord(
  { student, programName, expectedMonthlyFee }: FeeRow,
  month: number,
  year: number,
  paid: boolean
) {
  return {
    student_id: student.id,
    program_name: programName,
    month,
    year,
    monthly_fee: expectedMonthlyFee,
    paid_amount: paid ? expectedMonthlyFee : 0,
    balance_due: paid ? 0 : expectedMonthlyFee,
    status: paid ? 'paid' : 'unpaid',
  };
}

// PostgREST caps unpaginated responses. Always order by a stable, unique key
// before calling this helper so high-volume months and reports stay complete.
export async function readFeePages<T>(
  fetchPage: (
    from: number,
    to: number
  ) => PromiseLike<{ data: T[] | null; error: unknown }>
) {
  const rows: T[] = [];
  const size = 1000;
  while (true) {
    const { data, error } = await fetchPage(
      rows.length,
      rows.length + size - 1
    );
    if (error) throw error;
    if (!data?.length) break;
    rows.push(...data);
    if (data.length < size) break;
  }
  return rows;
}

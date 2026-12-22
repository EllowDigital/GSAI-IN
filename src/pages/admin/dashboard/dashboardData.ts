import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Tables } from '@/services/supabase/types';
import { supabase } from '@/services/supabase/client';

type MonthlyFee = Pick<
  Tables<'fees'>,
  'year' | 'month' | 'monthly_fee' | 'paid_amount'
>;
type Program = { name: string | null; count: number };
type Summary = { programs: Program[]; fees: MonthlyFee[] };
type DashboardDatabase = Database & {
  public: {
    Functions: {
      admin_dashboard_summary: {
        Args: Record<string, never>;
        Returns: Summary;
      };
    };
  };
};

async function readPages<T>(
  read: (
    start: number,
    end: number
  ) => PromiseLike<{
    data: T[] | null;
    error: unknown;
  }>
) {
  const rows: T[] = [];
  const pageSize = 1000;
  while (true) {
    const { data, error } = await read(rows.length, rows.length + pageSize - 1);
    if (error) throw error;
    if (!data?.length) break;
    rows.push(...data);
    if (data.length < pageSize) break;
  }
  return rows;
}

export async function fetchSummary(signal: AbortSignal): Promise<Summary> {
  const client = supabase as unknown as SupabaseClient<DashboardDatabase>;
  const { data, error } = await client
    .rpc('admin_dashboard_summary', {})
    .abortSignal(signal);
  if (!error && data) return data;
  // Keep existing installations usable while the new database migration rolls out.
  if (error && !['PGRST202', '42883'].includes(error.code)) throw error;
  const [students, fees] = await Promise.all([
    readPages((start, end) =>
      supabase
        .from('students')
        .select('program')
        .order('id')
        .range(start, end)
        .abortSignal(signal)
    ),
    readPages((start, end) =>
      supabase
        .from('fees')
        .select('year, month, monthly_fee, paid_amount')
        .order('id')
        .range(start, end)
        .abortSignal(signal)
    ),
  ]);
  return {
    programs: students.map(({ program }) => ({ name: program, count: 1 })),
    fees,
  };
}

export function summarize({ programs, fees }: Summary, now = new Date()) {
  const counts = new Map<string, number>();
  let students = 0;
  for (const row of programs) {
    const name = row.name?.trim() || 'Unassigned';
    counts.set(name, (counts.get(name) ?? 0) + Number(row.count));
    students += Number(row.count);
  }
  const monthly = new Map<number, { received: number; due: number }>();
  let total = 0;
  for (const fee of fees) {
    const key = fee.year * 12 + fee.month - 1;
    const row = monthly.get(key) ?? { received: 0, due: 0 };
    row.received += Number(fee.paid_amount ?? 0);
    row.due += Number(fee.monthly_fee ?? 0);
    total += Number(fee.paid_amount ?? 0);
    monthly.set(key, row);
  }
  const series = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() + index - 11, 1);
    const key = date.getFullYear() * 12 + date.getMonth();
    return {
      month: date.toLocaleString('en-IN', { month: 'short' }),
      label: date.toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
      ...(monthly.get(key) ?? { received: 0, due: 0 }),
    };
  });
  const current = series[11];
  return {
    students,
    total,
    series,
    current,
    collectionRate:
      current.due > 0
        ? Math.round((current.received / current.due) * 100)
        : null,
    programs: Array.from(counts, ([name, count]) => ({ name, count })).sort(
      (a, b) => b.count - a.count
    ),
  };
}

export async function fetchContentCounts(signal: AbortSignal) {
  const options = { count: 'exact', head: true } as const;
  const [blogs, news, events, gallery, announcements] = await Promise.all([
    supabase.from('blogs').select('id', options).abortSignal(signal),
    supabase.from('news').select('id', options).abortSignal(signal),
    supabase.from('events').select('id', options).abortSignal(signal),
    supabase.from('gallery_images').select('id', options).abortSignal(signal),
    supabase
      .from('announcements')
      .select('id', options)
      .eq('is_active', true)
      .abortSignal(signal),
  ]);
  const error = [blogs, news, events, gallery, announcements].find(
    (row) => row.error
  )?.error;
  if (error) throw error;
  return {
    blogs: blogs.count,
    news: news.count,
    events: events.count,
    gallery: gallery.count,
    announcements: announcements.count,
  };
}

export const money = (amount: number) =>
  '₹' + amount.toLocaleString('en-IN', { maximumFractionDigits: 2 });

export async function fetchActivity(signal: AbortSignal) {
  const newest = { ascending: false, nullsFirst: false };
  const [enrollment, fee, student] = await Promise.all([
    supabase
      .from('enrollment_requests')
      .select('id,student_name,program,status,created_at')
      .order('created_at', newest)
      .limit(5)
      .abortSignal(signal),
    supabase
      .from('fees')
      .select('id,month,year,paid_amount,updated_at')
      .eq('status', 'paid')
      .order('updated_at', newest)
      .limit(5)
      .abortSignal(signal),
    supabase
      .from('students')
      .select('id,name,program,created_at')
      .order('created_at', newest)
      .limit(5)
      .abortSignal(signal),
  ]);
  const error = enrollment.error || fee.error || student.error;
  if (error) throw error;
  return [
    ...(enrollment.data || []).map((row) => ({
      id: 'enrollment-' + row.id,
      section: 'enrollments' as const,
      title: 'Application from ' + row.student_name,
      detail: row.program + ' · ' + row.status,
      time: row.created_at,
    })),
    ...(fee.data || []).map((row) => ({
      id: 'fee-' + row.id,
      section: 'fees' as const,
      title: 'Fee paid · ' + money(row.paid_amount),
      detail: new Date(row.year, row.month - 1, 1).toLocaleString('en-IN', {
        month: 'long',
        year: 'numeric',
      }),
      time: row.updated_at,
    })),
    ...(student.data || []).map((row) => ({
      id: 'student-' + row.id,
      section: 'students' as const,
      title: row.name + ' joined',
      detail: row.program,
      time: row.created_at,
    })),
  ]
    .filter((row) => Number.isFinite(Date.parse(row.time)))
    .sort((a, b) => Date.parse(b.time) - Date.parse(a.time))
    .slice(0, 8);
}

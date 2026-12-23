import { lazy, Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';
import type { Tables } from '@/services/supabase/types';
import {
  CheckSquare,
  Download,
  LayoutGrid,
  List,
  Users,
  Zap,
  Loader2,
} from 'lucide-react';
import FeeSummaryCard from './FeeSummaryCard';
import FeesTable from './FeesTable';
import FeesFilterBar from './FeesFilterBar';
import { exportFeesToCsv } from '@/utils/exportToCsv';
import FeesCards, { type FeeRow, type FeeStudent } from './FeesCards';
import FeesGroupedCards from './FeesGroupedCards';
import RefreshButton from './RefreshButton';
import { toast } from '@/hooks/useToast';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogHeader,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog';
import { useProgramFees } from './FeeSettingsCard';
import { useAdminView } from '@/hooks/useAdminView';
import { FeeCardsGridSkeleton, FeeTableSkeleton } from './AdminSkeletons';
import { Skeleton } from '@/components/ui/skeleton';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';
import {
  buildFeeRows,
  newFeeRecord,
  selectedUnpaid,
  readFeePages,
  type ReminderContact,
} from './FeeRecords';

const FeeAnalyticsChart = lazy(() => import('./FeeAnalyticsChart'));
const FeeEditModal = lazy(() => import('./FeeEditModal'));
const FeeHistoryDrawer = lazy(() => import('./FeeHistoryDrawer'));

type Action =
  | { kind: 'delete'; row: Pick<FeeRow, 'student' | 'programName' | 'fee'> }
  | { kind: 'generate'; rows: FeeRow[] }
  | { kind: 'paid'; rows: FeeRow[] };

const layouts = [
  { id: 'cards', label: 'Card view', icon: LayoutGrid },
  { id: 'table', label: 'Table view', icon: List },
  { id: 'grouped', label: 'Group by student', icon: Users },
] as const;

function useFeeData(month: number, year: number, withContacts: boolean) {
  // Fee views don't need identity numbers or other student directory fields.
  const students = useQuery({
    queryKey: ['students', 'fee-list'],
    queryFn: ({ signal }) =>
      readFeePages((from, to) =>
        supabase
          .from('students')
          .select(
            'id,name,program,profile_image_url,parent_contact,parent_name,parent_email,default_monthly_fee,discount_percent'
          )
          .order('name')
          .order('id')
          .range(from, to)
          .abortSignal(signal)
      ),
    staleTime: 60_000,
  });
  const contacts = useQuery({
    queryKey: ['enrollment-request-emails'],
    queryFn: ({ signal }) =>
      readFeePages<ReminderContact>((from, to) =>
        supabase
          .from('enrollment_requests')
          .select('linked_student_id,student_email,parent_email')
          .not('linked_student_id', 'is', null)
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .range(from, to)
          .abortSignal(signal)
          .overrideTypes<ReminderContact[], { merge: false }>()
      ),
    enabled: withContacts,
    staleTime: 60_000,
  });
  const fees = useQuery({
    queryKey: ['fees', month, year],
    queryFn: ({ signal }) =>
      readFeePages((from, to) =>
        supabase
          .from('fees')
          .select('*')
          .eq('month', month)
          .eq('year', year)
          .order('id', { ascending: false })
          .range(from, to)
          .abortSignal(signal)
      ),
    staleTime: 30_000,
  });
  const programs = useQuery({
    queryKey: ['all-student-programs', 'fee-list'],
    queryFn: ({ signal }) =>
      readFeePages((from, to) =>
        supabase
          .from('student_programs')
          .select('student_id,program_name')
          .order('is_primary', { ascending: false })
          .order('id')
          .range(from, to)
          .abortSignal(signal)
      ),
    staleTime: 300_000,
  });
  const overrides = useQuery({
    queryKey: ['student-program-fee-overrides'],
    queryFn: ({ signal }) =>
      readFeePages((from, to) =>
        supabase
          .from('student_program_fee_overrides')
          .select('student_id,program_name,monthly_fee')
          .order('id')
          .range(from, to)
          .abortSignal(signal)
      ),
    staleTime: 300_000,
  });
  const rates = useProgramFees();
  const rows = useMemo(
    () =>
      buildFeeRows(
        students.data ?? [],
        programs.data ?? [],
        fees.data ?? [],
        overrides.data ?? [],
        rates.data ?? {},
        contacts.data ?? []
      ),
    [
      students.data,
      programs.data,
      fees.data,
      overrides.data,
      rates.data,
      contacts.data,
    ]
  );
  const required = [fees, students, programs, overrides, rates];
  return {
    rows,
    fees: fees.data ?? [],
    error: required.some((query) => query.isError),
    loading: required.some((query) => query.isPending),
    refreshing: required.some((query) => query.isFetching),
    refresh: async () => {
      const queries = withContacts ? [...required, contacts] : required;
      await Promise.all(
        queries.map((query) => query.refetch({ throwOnError: true }))
      );
    },
  };
}

export default function FeesManagerPanel({
  section,
}: {
  section: 'records' | 'stats';
}) {
  const records = section === 'records';
  const [params, setParams] = useSearchParams();
  const status = params.get('status');
  const filterStatus =
    records && ['paid', 'partial', 'unpaid'].includes(status) ? status : '';
  const [filterMonth, setFilterMonth] = useState(
    () => new Date().getMonth() + 1
  );
  const [filterYear, setFilterYear] = useState(() => new Date().getFullYear());
  const [filterName, setFilterName] = useState('');
  const [editing, setEditing] = useState<Pick<
    FeeRow,
    'student' | 'programName' | 'fee'
  > | null>(null);
  const [historyStudent, setHistoryStudent] = useState<FeeStudent | null>(null);
  const [viewMode, setViewMode] = useAdminView('fees');
  const [bulkMode, setBulkMode] = useState(false);
  const [selection, setSelection] = useState(new Set<string>());
  const [action, setAction] = useState<Action | null>(null);
  const client = useQueryClient();
  const {
    rows: allRows,
    fees,
    error,
    loading,
    refreshing,
    refresh,
  } = useFeeData(filterMonth, filterYear, records && viewMode !== 'table');
  const period = new Date(filterYear, filterMonth - 1, 1).toLocaleDateString(
    'en-IN',
    { month: 'long', year: 'numeric' }
  );
  const rows = useMemo(() => {
    const name = filterName.trim().toLowerCase();
    return allRows.filter(
      (row) =>
        (!name || row.student.name.toLowerCase().includes(name)) &&
        (!filterStatus || (row.fee?.status || 'unpaid') === filterStatus)
    );
  }, [filterName, filterStatus, allRows]);
  const selected = useMemo(
    () => selectedUnpaid(rows, selection, filterMonth, filterYear),
    [rows, selection, filterMonth, filterYear]
  );
  const missing = useMemo(() => allRows.filter((row) => !row.fee), [allRows]);
  const filtered = Boolean(filterName.trim() || filterStatus);
  const clearSelection = () => setSelection(new Set());
  const setFilterStatus = (value: string) => {
    clearSelection();
    const next = new URLSearchParams(params);
    if (value) next.set('status', value);
    else next.delete('status');
    setParams(next, { replace: true });
  };
  const clearFilters = () => {
    setFilterStatus('');
    setFilterName('');
  };
  const toggleSelection = (key: string) =>
    setSelection((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const mutation = useMutation({
    mutationFn: async (task: Action) => {
      if (task.kind === 'delete') {
        const { error } = await supabase
          .from('fees')
          .delete()
          .eq('id', task.row.fee.id)
          .eq('student_id', task.row.student.id)
          .eq('month', filterMonth)
          .eq('year', filterYear)
          .select('id')
          .single();
        if (error) throw error;
        return;
      }
      const newRecords = task.rows
        .filter((row) => !row.fee)
        .map((row) =>
          newFeeRecord(row, filterMonth, filterYear, task.kind === 'paid')
        );
      if (task.kind === 'paid') {
        // Preserve receipt links, notes and the original billed amount. Check the
        // selected period and previous amounts before updating a changed record.
        const existing = task.rows.flatMap((row) => (row.fee ? [row.fee] : []));
        const markPaid = async (fee: Tables<'fees'>) => {
          const { error } = await supabase
            .from('fees')
            .update({
              status: 'paid',
              paid_amount: fee.monthly_fee,
              balance_due: 0,
              updated_at: new Date().toISOString(),
            })
            .eq('id', fee.id)
            .eq('student_id', fee.student_id)
            .eq('month', filterMonth)
            .eq('year', filterYear)
            .eq('paid_amount', fee.paid_amount)
            .eq('monthly_fee', fee.monthly_fee)
            .select('id')
            .single();
          if (error) throw error;
        };
        for (let i = 0; i < existing.length; i += 6) {
          const results = await Promise.allSettled(
            existing.slice(i, i + 6).map(markPaid)
          );
          const failed = results.find((result) => result.status === 'rejected');
          if (failed?.status === 'rejected') throw failed.reason;
        }
      }
      if (newRecords.length) {
        const { error } = await supabase.from('fees').insert(newRecords);
        if (error) throw error;
      }
    },
    onSuccess: (_, task) => {
      toast({
        title:
          task.kind === 'delete'
            ? 'Fee record deleted'
            : task.kind === 'paid'
              ? task.rows.length + ' marked as paid'
              : task.rows.length + ' fee records created',
      });
    },
    onError: (reason, task) => {
      toast({
        title:
          task.kind === 'paid'
            ? 'Some payments may have changed. Review the refreshed records.'
            : 'Could not update fees',
        description:
          mapSupabaseErrorToFriendly(reason)?.message ||
          'Review the records and try again.',
        variant: 'error',
      });
    },
    onSettled: () => {
      setAction(null);
      clearSelection();
      setBulkMode(false);
      void client.invalidateQueries({ queryKey: ['fees'] });
      void client.invalidateQueries({
        queryKey: ['admin-notification-counts'],
      });
    },
  });

  if (error)
    return (
      <div
        className="admin-panel flex flex-wrap items-center gap-3 p-5 text-sm"
        role="alert"
      >
        Couldn’t load fee records.{' '}
        <RefreshButton isLoading={refreshing} onRefresh={refresh} />
      </div>
    );

  if (!records) {
    const paid = rows.filter((row) => row.fee?.status === 'paid').length;
    const due = rows.reduce(
      (sum, row) => sum + (row.fee?.balance_due ?? row.expectedMonthlyFee),
      0
    );
    return (
      <div className="space-y-4">
        <section className="admin-panel space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">{period}</h2>
            <RefreshButton
              isLoading={refreshing}
              onRefresh={async () => {
                await Promise.all([
                  refresh(),
                  client.invalidateQueries(
                    { queryKey: ['fees', 'analytics'] },
                    { throwOnError: true }
                  ),
                ]);
              }}
            />
          </div>
          {loading ? (
            <Skeleton className="h-20" />
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ['Student programs', rows.length],
                ['Paid', paid],
                ['Pending', rows.length - paid],
                ['Total due', '₹' + due.toLocaleString('en-IN')],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="min-w-0 rounded-lg bg-muted/70 p-3 [overflow-wrap:anywhere]"
                >
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="mt-1 text-lg font-semibold">{value}</p>
                </div>
              ))}
            </div>
          )}
          <FeeSummaryCard fees={fees} loading={loading} />
        </section>
        <Suspense fallback={<Skeleton className="h-80" />}>
          <FeeAnalyticsChart />
        </Suspense>
      </div>
    );
  }

  const Results =
    viewMode === 'cards'
      ? FeesCards
      : viewMode === 'table'
        ? FeesTable
        : FeesGroupedCards;
  return (
    <div className="space-y-4">
      <section
        className="admin-panel space-y-3 p-3 sm:p-4"
        aria-label="Fee controls"
      >
        <FeesFilterBar
          filterMonth={filterMonth}
          filterYear={filterYear}
          filterStatus={filterStatus}
          filterName={filterName}
          setFilterMonth={(month) => {
            clearSelection();
            setFilterMonth(month);
          }}
          setFilterYear={(year) => {
            clearSelection();
            setFilterYear(year);
          }}
          setFilterStatus={setFilterStatus}
          setFilterName={(name) => {
            clearSelection();
            setFilterName(name);
          }}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Fee layout"
              className="inline-flex rounded-lg border bg-muted/60 p-0.5"
            >
              {layouts.map(({ id, label, icon: Icon }) => (
                <Button
                  size="icon"
                  variant="ghost"
                  key={id}
                  className="h-9 w-10 rounded-md aria-pressed:bg-card aria-pressed:text-primary aria-pressed:shadow-sm"
                  aria-label={label}
                  title={label}
                  aria-pressed={viewMode === id}
                  onClick={() => setViewMode(id)}
                >
                  <Icon />
                </Button>
              ))}
            </div>
            <Button
              aria-pressed={bulkMode}
              variant={bulkMode ? 'secondary' : 'outline'}
              className="px-2.5"
              onClick={() => {
                clearSelection();
                setBulkMode(!bulkMode);
              }}
            >
              <CheckSquare />
              {bulkMode ? 'Done' : 'Select'}
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <RefreshButton
              onRefresh={refresh}
              isLoading={refreshing}
              showText={false}
            />
            <Button
              variant="outline"
              className="px-3"
              disabled={!rows.length || loading}
              onClick={() => exportFeesToCsv(rows, filterMonth, filterYear)}
            >
              <Download />
              Export CSV
            </Button>
            <Button
              disabled={
                loading || refreshing || !missing.length || mutation.isPending
              }
              onClick={() => setAction({ kind: 'generate', rows: missing })}
            >
              <Zap />
              Generate fees
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 border-t pt-3 text-xs text-muted-foreground sm:text-sm">
          <span role="status">
            {loading
              ? 'Loading…'
              : rows.length + ' of ' + allRows.length + ' records'}{' '}
            · {period}
          </span>
          {filtered && (
            <button
              className="min-h-9 font-medium text-primary hover:underline"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          )}
        </div>
      </section>
      {bulkMode && (
        <div className="admin-panel flex flex-wrap items-center gap-2 p-3 text-sm">
          <span>{selected.length} selected</span>
          <Button
            size="sm"
            variant="outline"
            disabled={loading}
            onClick={() =>
              setSelection(
                new Set(
                  rows
                    .filter((row) => row.fee?.status !== 'paid')
                    .map((row) => row.rowKey)
                )
              )
            }
          >
            Select all unpaid
          </Button>
          <Button size="sm" variant="ghost" onClick={clearSelection}>
            Clear
          </Button>
          <Button
            className="sm:ml-auto"
            disabled={
              loading || refreshing || !selected.length || mutation.isPending
            }
            onClick={() => setAction({ kind: 'paid', rows: selected })}
          >
            Mark as paid
          </Button>
        </div>
      )}
      {loading ? (
        viewMode === 'table' ? (
          <FeeTableSkeleton />
        ) : (
          <FeeCardsGridSkeleton />
        )
      ) : rows.length === 0 ? (
        <div className="admin-panel space-y-3 p-8 text-center text-sm text-muted-foreground">
          <p>
            {filtered
              ? 'No students match these filters.'
              : 'No students available for this period.'}
          </p>
          {filtered && (
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </div>
      ) : (
        <Results
          rows={rows}
          onEditFee={setEditing}
          onShowHistory={setHistoryStudent}
          onDeleteFee={(row) => setAction({ kind: 'delete', row })}
          bulkMode={bulkMode}
          selectedIds={selection}
          onToggleSelect={toggleSelection}
          filterMonth={filterMonth}
          filterYear={filterYear}
        />
      )}
      <Suspense
        fallback={
          <div role="status" className="p-3 text-sm">
            Opening payment details…
          </div>
        }
      >
        {editing && (
          <FeeEditModal
            open
            onClose={() => setEditing(null)}
            student={editing.student}
            fee={editing.fee}
            month={filterMonth}
            year={filterYear}
            programName={editing.programName}
          />
        )}
        {historyStudent && (
          <FeeHistoryDrawer
            open
            student={historyStudent}
            allFees={fees}
            onClose={() => setHistoryStudent(null)}
          />
        )}
      </Suspense>
      <AlertDialog
        open={!!action}
        onOpenChange={(open) => {
          if (!open && !mutation.isPending) setAction(null);
        }}
      >
        {action && (
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {action.kind === 'delete'
                  ? 'Delete fee record?'
                  : action.kind === 'paid'
                    ? 'Mark selected records as paid?'
                    : 'Generate missing fees?'}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {action.kind === 'delete'
                  ? 'Permanently delete the ' +
                    period +
                    ' fee for ' +
                    action.row.student.name +
                    ' (' +
                    action.row.programName +
                    ')? This cannot be undone.'
                  : action.kind === 'paid'
                    ? 'Record full payment for ' +
                      action.rows.length +
                      ' selected student programs in ' +
                      period +
                      '.'
                    : 'Create ' +
                      action.rows.length +
                      ' missing records across all student programs for ' +
                      period +
                      ', including those outside the current filters. Existing records will stay unchanged.'}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2">
              <AlertDialogCancel disabled={mutation.isPending}>
                Cancel
              </AlertDialogCancel>
              <Button
                variant={action.kind === 'delete' ? 'destructive' : 'default'}
                disabled={mutation.isPending}
                onClick={() => mutation.mutate(action)}
              >
                {mutation.isPending && <Loader2 className="animate-spin" />}
                {action.kind === 'delete'
                  ? 'Delete record'
                  : action.kind === 'paid'
                    ? 'Mark as paid'
                    : 'Generate fees'}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        )}
      </AlertDialog>
    </div>
  );
}

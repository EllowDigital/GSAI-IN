import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarClock,
  Globe,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { supabase } from '@/services/supabase/client';
import {
  academyBatchesKey,
  useAcademyBatches,
} from '@/hooks/useAcademyBatches';
import { useAdminCreateAction } from '@/hooks/useAdminCreateAction';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from '@/components/ui/sonner';
import {
  WEEK_DAYS,
  academyBatchTime,
  ageLabel,
  daysFromLabel,
  daysLabel,
  programSchedules,
  type AcademyBatch,
} from '@/utils/batchTimings';
import { batchFormError, type BatchForm } from './batchForm';

const ALL = 'all';
const programNames = Object.keys(programSchedules);

const emptyForm: BatchForm = {
  name: '',
  program: ALL,
  days: ['Mon', 'Wed', 'Fri'],
  start: '06:00',
  end: '07:00',
  minAge: '',
  maxAge: '',
  note: '',
  active: true,
};

function toForm(batch: AcademyBatch): BatchForm {
  return {
    name: batch.name,
    program: batch.program_name ?? ALL,
    days: daysFromLabel(batch.days),
    start: batch.start_time.slice(0, 5),
    end: batch.end_time?.slice(0, 5) ?? '',
    minAge: batch.min_age?.toString() ?? '',
    maxAge: batch.max_age?.toString() ?? '',
    note: batch.note ?? '',
    active: batch.is_active,
  };
}

export default function BatchManager() {
  const queryClient = useQueryClient();
  const {
    data: batches = [],
    isLoading,
    isError,
    refetch,
  } = useAcademyBatches();
  const [filter, setFilter] = useState(ALL);
  const [editing, setEditing] = useState<AcademyBatch | null>(null);
  const [form, setForm] = useState<BatchForm | null>(null);
  const [removing, setRemoving] = useState<AcademyBatch | null>(null);

  useAdminCreateAction(() => {
    setEditing(null);
    setForm(emptyForm);
  });

  // How many student enrolments sit in each batch.
  const { data: placed } = useQuery({
    queryKey: ['student-programs', 'academy-batch-counts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('student_programs')
        .select('academy_batch_id')
        .not('academy_batch_id', 'is', null);
      if (error) throw error;
      const counts = new Map<string, number>();
      for (const row of data ?? [])
        if (row.academy_batch_id)
          counts.set(
            row.academy_batch_id,
            (counts.get(row.academy_batch_id) ?? 0) + 1
          );
      return counts;
    },
  });

  const shown = useMemo(
    () =>
      batches.filter(
        (batch) =>
          filter === ALL || !batch.program_name || batch.program_name === filter
      ),
    [batches, filter]
  );

  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: academyBatchesKey });

  const save = useMutation({
    mutationFn: async (values: BatchForm) => {
      const row = {
        name: values.name.trim(),
        program_name: values.program === ALL ? null : values.program,
        days: daysLabel(values.days),
        start_time: values.start,
        end_time: values.end || null,
        min_age: values.minAge ? Number(values.minAge) : null,
        max_age: values.maxAge ? Number(values.maxAge) : null,
        note: values.note.trim() || null,
        is_active: values.active,
      };
      const { error } = editing
        ? await supabase
            .from('academy_batches')
            .update(row)
            .eq('id', editing.id)
        : await supabase
            .from('academy_batches')
            .insert({ ...row, display_order: batches.length });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(editing ? 'Batch updated.' : 'Batch added.');
      setForm(null);
      setEditing(null);
      void refresh();
    },
    onError: () =>
      toast.error('The batch could not be saved. Please try again.'),
  });

  const toggle = useMutation({
    mutationFn: async (batch: AcademyBatch) => {
      const { error } = await supabase
        .from('academy_batches')
        .update({ is_active: !batch.is_active })
        .eq('id', batch.id);
      if (error) throw error;
    },
    onSuccess: () => void refresh(),
    onError: () => toast.error('The batch could not be updated.'),
  });

  const remove = useMutation({
    mutationFn: async (batch: AcademyBatch) => {
      const { error } = await supabase
        .from('academy_batches')
        .delete()
        .eq('id', batch.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success('Batch removed.');
      setRemoving(null);
      void refresh();
      void queryClient.invalidateQueries({ queryKey: ['student-programs'] });
      void queryClient.invalidateQueries({
        queryKey: ['all-student-programs'],
      });
    },
    onError: () => toast.error('The batch could not be removed.'),
  });

  const problem = form ? batchFormError(form) : null;
  const set = <K extends keyof BatchForm>(key: K, value: BatchForm[K]) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));

  return (
    <div className="min-w-0 space-y-5">
      <div className="admin-toolbar">
        <div className="flex min-w-0 items-center gap-2">
          <Label htmlFor="batch-filter" className="shrink-0 text-sm">
            Programme
          </Label>
          <Select value={filter} onValueChange={setFilter}>
            <SelectTrigger id="batch-filter" className="w-44 sm:w-52">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All programmes</SelectItem>
              {programNames.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setForm(emptyForm);
          }}
        >
          <Plus className="h-4 w-4" /> Add batch
        </Button>
      </div>

      {isLoading ? (
        <div className="admin-card-grid">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-40 rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <div role="alert" className="admin-panel p-5 text-sm">
          Batches could not be loaded.{' '}
          <Button
            variant="link"
            className="h-auto p-0"
            onClick={() => void refetch()}
          >
            Try again
          </Button>
        </div>
      ) : shown.length === 0 ? (
        <div className="admin-panel flex flex-col items-center gap-3 px-5 py-12 text-center">
          <CalendarClock
            className="h-9 w-9 text-muted-foreground"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-semibold">
              {batches.length
                ? 'No batches for this programme'
                : 'No academy batches yet'}
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
              Add a batch for one programme or all of them, with days, times and
              an age range. Active batches appear on the programme pages and can
              be given to students.
            </p>
          </div>
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((batch) => (
            <li
              key={batch.id}
              className={
                'admin-panel flex min-w-0 flex-col gap-3 p-4 ' +
                (batch.is_active ? '' : 'opacity-70')
              }
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate font-semibold leading-snug">
                    {batch.name}
                  </h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {batch.program_name ?? 'All programmes'}
                  </p>
                </div>
                <Switch
                  checked={batch.is_active}
                  disabled={toggle.isPending}
                  onCheckedChange={() => toggle.mutate(batch)}
                  aria-label={`${batch.name} is active`}
                />
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                <dt className="text-muted-foreground">Days</dt>
                <dd>{batch.days}</dd>
                <dt className="text-muted-foreground">Time</dt>
                <dd className="font-medium tabular-nums">
                  {academyBatchTime(batch)}
                </dd>
                <dt className="text-muted-foreground">Ages</dt>
                <dd>{ageLabel(batch.min_age, batch.max_age)}</dd>
              </dl>
              {batch.note && (
                <p className="text-sm text-muted-foreground">{batch.note}</p>
              )}
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary" className="gap-1">
                    <Users className="h-3 w-3" aria-hidden="true" />
                    {placed?.get(batch.id) ?? 0} placed
                  </Badge>
                  {!batch.is_active && <Badge variant="outline">Off</Badge>}
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Edit ${batch.name}`}
                    onClick={() => {
                      setEditing(batch);
                      setForm(toForm(batch));
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${batch.name}`}
                    onClick={() => setRemoving(batch)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <section aria-labelledby="website-timings-title" className="admin-panel">
        <div className="admin-panel-header">
          <h2
            id="website-timings-title"
            className="flex items-center gap-2 font-semibold"
          >
            <Globe
              className="h-4 w-4 text-muted-foreground"
              aria-hidden="true"
            />
            Standard timings on the website
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Each programme page lists these. Batches you add above appear beside
            them; students can be given either, or a typed timing of their own.
          </p>
        </div>
        <dl className="grid grid-cols-1 gap-x-6 p-4 text-sm sm:grid-cols-2 sm:p-5">
          {Object.entries(programSchedules)
            .filter(([name]) => filter === ALL || name === filter)
            .map(([name, schedule]) => (
              <div
                key={name}
                className="flex min-w-0 flex-col border-b py-2 last:border-0"
              >
                <dt className="font-medium">{name}</dt>
                <dd className="text-muted-foreground">{schedule}</dd>
              </div>
            ))}
        </dl>
      </section>

      <Dialog open={!!form} onOpenChange={(open) => !open && setForm(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit batch' : 'Add batch'}</DialogTitle>
            <DialogDescription>
              Set who the batch is for and when it trains.
            </DialogDescription>
          </DialogHeader>
          {form && (
            <form
              id="batch-form"
              className="grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (!problem) save.mutate(form);
              }}
            >
              <div className="grid gap-1.5">
                <Label htmlFor="batch-name">Batch name</Label>
                <Input
                  id="batch-name"
                  value={form.name}
                  maxLength={60}
                  placeholder="Kids morning batch"
                  onChange={(e) => set('name', e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="batch-program">Programme</Label>
                <Select
                  value={form.program}
                  onValueChange={(value) => set('program', value)}
                >
                  <SelectTrigger id="batch-program">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>All programmes</SelectItem>
                    {[
                      ...new Set([
                        ...programNames,
                        ...(form.program !== ALL ? [form.program] : []),
                      ]),
                    ].map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <fieldset className="grid gap-1.5">
                <legend className="mb-1.5 text-sm font-medium">Days</legend>
                <div className="flex flex-wrap gap-1.5">
                  {WEEK_DAYS.map((day) => {
                    const on = form.days.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        aria-pressed={on}
                        onClick={() =>
                          set(
                            'days',
                            on
                              ? form.days.filter((d) => d !== day)
                              : [...form.days, day]
                          )
                        }
                        className={
                          'h-9 min-w-11 rounded-md border px-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ' +
                          (on
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'bg-background text-muted-foreground hover:bg-muted')
                        }
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="batch-start">Starts</Label>
                  <Input
                    id="batch-start"
                    type="time"
                    value={form.start}
                    onChange={(e) => set('start', e.target.value)}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="batch-end">Ends (optional)</Label>
                  <Input
                    id="batch-end"
                    type="time"
                    value={form.end}
                    onChange={(e) => set('end', e.target.value)}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="batch-min-age">Youngest age</Label>
                  <Input
                    id="batch-min-age"
                    inputMode="numeric"
                    placeholder="Any"
                    value={form.minAge}
                    onChange={(e) =>
                      set(
                        'minAge',
                        e.target.value.replace(/\D/g, '').slice(0, 2)
                      )
                    }
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="batch-max-age">Oldest age</Label>
                  <Input
                    id="batch-max-age"
                    inputMode="numeric"
                    placeholder="Any"
                    value={form.maxAge}
                    onChange={(e) =>
                      set(
                        'maxAge',
                        e.target.value.replace(/\D/g, '').slice(0, 2)
                      )
                    }
                  />
                </div>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="batch-note">Note (optional)</Label>
                <Input
                  id="batch-note"
                  value={form.note}
                  maxLength={200}
                  placeholder="Women-only, beginners, competition squad…"
                  onChange={(e) => set('note', e.target.value)}
                />
              </div>
              <label className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm">
                <span>
                  <span className="font-medium">Active</span>
                  <span className="block text-muted-foreground">
                    Shown on programme pages and offered for students.
                  </span>
                </span>
                <Switch
                  checked={form.active}
                  onCheckedChange={(checked) => set('active', checked)}
                />
              </label>
              {problem && (
                <p className="text-sm text-muted-foreground">{problem}</p>
              )}
            </form>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="batch-form"
              disabled={!!problem || save.isPending}
            >
              {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing ? 'Save changes' : 'Add batch'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={!!removing}
        onOpenChange={(open) => !open && setRemoving(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {removing?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              {removing && (placed?.get(removing.id) ?? 0) > 0
                ? `${placed?.get(removing.id)} student enrolment(s) are placed in this batch. They will show no batch until you set a new one.`
                : 'No students are placed in this batch.'}{' '}
              This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                if (removing) remove.mutate(removing);
              }}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

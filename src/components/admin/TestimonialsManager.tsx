import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';
import { useToast } from '@/hooks/useToast';
import { programs } from '@/constants/programsData';
import { usePublishingAccess } from './usePublishingAccess';
import RefreshButton from './RefreshButton';
import type { Tables } from '@/services/supabase/types';
import {
  Pencil,
  Plus,
  Trash2,
  Star,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  Clock3,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { AdminPageHeader } from './AdminPageHeader';
import { AdminRecord, AdminRecords } from './AdminRecords';
import { useAdminView } from '@/hooks/useAdminView';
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
import { PublishingStatus, PublishingTools } from './PublishingTools';
import { useAdminCreateAction } from '@/hooks/useAdminCreateAction';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';

type Review = Pick<
  Tables<'program_testimonials'>,
  'id' | 'student_name' | 'program_slug' | 'review' | 'rating' | 'is_published'
>;
const blankReview = {
  program_slug: '',
  student_name: '',
  review: '',
  rating: 5,
};

export default function TestimonialsManager() {
  const { canRead, canCreate, canUpdate, canDelete, requireAccess } =
    usePublishingAccess('testimonials');
  const hasActions = canUpdate || canDelete;
  const queryClient = useQueryClient();
  const [view, setView] = useAdminView('testimonials');
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    student_name: string;
  } | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Review | null>(null);
  const [form, setForm] = useState(blankReview);
  const [query, setQuery] = useState('');
  const [program, setProgram] = useState('');
  const [status, setStatus] = useState('');
  const resetFilters = () => {
    setQuery('');
    setProgram('');
    setStatus('');
  };
  const openCreate = () => {
    if (!canCreate) return;
    setEditing(null);
    setForm(blankReview);
    setShowForm(true);
  };
  useAdminCreateAction(openCreate);
  const openEdit = (item: Review) => {
    if (!canUpdate) return;
    const { program_slug, student_name, review, rating } = item;
    setEditing(item);
    setForm({ program_slug, student_name, review, rating });
    setShowForm(true);
  };
  const { toast } = useToast();

  const getFriendlySupabaseMessage = (error: unknown, fallback: string) => {
    const friendly = mapSupabaseErrorToFriendly(error);
    if (friendly?.message) return friendly.message;
    if (error instanceof Error && error.message) return error.message;
    return fallback;
  };

  const {
    data: testimonials = [],
    isLoading: loading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin-program-testimonials'],
    enabled: canRead,
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase
        .from('program_testimonials')
        .select('id, program_slug, student_name, review, rating, is_published')
        .order('created_at', { ascending: false })
        .abortSignal(signal);
      if (error) throw error;
      return data ?? [];
    },
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  });

  const invalidateTestimonials = () => {
    return queryClient.invalidateQueries({
      queryKey: ['admin-program-testimonials'],
    });
  };

  const saveMutation = useMutation({
    mutationFn: async () => {
      requireAccess(editing ? 'update' : 'create');
      const payload = {
        program_slug: form.program_slug,
        student_name: form.student_name.trim(),
        review: form.review.trim(),
        rating: form.rating,
      };
      const table = supabase.from('program_testimonials');
      const { error } = editing
        ? await table.update(payload).eq('id', editing.id).select('id').single()
        : await table.insert(payload);

      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: editing ? 'Testimonial updated' : 'Testimonial added' });
      if (!editing) resetFilters();
      setShowForm(false);
    },
    onSettled: invalidateTestimonials,
    onError: (error) => {
      toast({
        title: 'Error',
        description: getFriendlySupabaseMessage(
          error,
          'Could not save the testimonial.'
        ),
        variant: 'error',
      });
    },
  });

  const togglePublishMutation = useMutation({
    mutationFn: async ({ id, current }: { id: string; current: boolean }) => {
      requireAccess('update');
      const { error, count } = await supabase
        .from('program_testimonials')
        .update({ is_published: !current }, { count: 'exact' })
        .eq('id', id)
        .eq('is_published', current);

      if (error) throw error;
      if (count !== 1)
        throw new Error('The review changed or is no longer editable.');
    },
    onSuccess: (_, { current }) => {
      toast({
        title: current ? 'Testimonial unpublished' : 'Testimonial published',
      });
    },
    onSettled: invalidateTestimonials,
    onError: (error) => {
      toast({
        title: 'Update failed',
        description: getFriendlySupabaseMessage(
          error,
          'Could not update publish status.'
        ),
        variant: 'error',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      requireAccess('delete');
      const { error, count } = await supabase
        .from('program_testimonials')
        .delete({ count: 'exact' })
        .eq('id', id);

      if (error) throw error;
      if (count !== 1)
        throw new Error(
          'This review is no longer available or you cannot delete it.'
        );
    },
    onSuccess: () => {
      toast({ title: 'Deleted', description: 'Testimonial removed.' });
    },
    onSettled: () => {
      setDeleteTarget(null);
      return invalidateTestimonials();
    },
    onError: (error) => {
      toast({
        title: 'Delete failed',
        description: getFriendlySupabaseMessage(
          error,
          'Could not delete testimonial.'
        ),
        variant: 'error',
      });
    },
  });

  const handleSave = () => {
    if (saveMutation.isPending) return;
    if (
      !form.program_slug ||
      !form.student_name.trim() ||
      !form.review.trim()
    ) {
      toast({
        title: 'Missing fields',
        description: 'Fill all required fields.',
        variant: 'error',
      });
      return;
    }

    saveMutation.mutate();
  };

  const publishedCount = testimonials.filter(
    (item) => item.is_published
  ).length;
  const draftCount = testimonials.length - publishedCount;

  const term = query.trim().toLowerCase();
  const filtered = Boolean(query || status || program);
  const matching = testimonials.filter((item) => {
    if (status && item.is_published !== (status === 'published')) return false;
    if (program && item.program_slug !== program) return false;
    return (
      !term ||
      item.student_name.toLowerCase().includes(term) ||
      item.review.toLowerCase().includes(term)
    );
  });
  const average = testimonials.length
    ? (
        testimonials.reduce((sum, item) => sum + item.rating, 0) /
        testimonials.length
      ).toFixed(1)
    : null;

  if (!canRead) return null;

  const statusBadge = (published: boolean) =>
    published ? (
      <Badge
        variant="outline"
        className="gap-1 border-emerald-200 bg-emerald-50 text-emerald-800"
      >
        <CheckCircle2 className="h-3 w-3" /> Published
      </Badge>
    ) : (
      <Badge
        variant="outline"
        className="gap-1 border-amber-200 bg-amber-50 text-amber-800"
      >
        <Clock3 className="h-3 w-3" /> Draft
      </Badge>
    );

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Testimonials"
        description="Student reviews for the academy’s program pages."
        actions={
          <>
            <RefreshButton
              showText={false}
              isLoading={isFetching}
              onRefresh={async () => {
                await refetch({ throwOnError: true });
              }}
            />
            {canCreate && (
              <Button onClick={openCreate}>
                <Plus /> Add testimonial
              </Button>
            )}
          </>
        }
      />
      <PublishingTools
        layout={{ view, onChange: setView }}
        search={query}
        onSearch={setQuery}
        placeholder="Search students or reviews"
        count={matching.length}
        total={testimonials.length}
        noun={testimonials.length === 1 ? 'review' : 'reviews'}
        onReset={filtered ? resetFilters : undefined}
        summary={
          average && (
            <>
              <span className="inline-flex items-center gap-1">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />{' '}
                {average} average
              </span>
              <span>
                {Math.round((publishedCount / testimonials.length) * 100)}%
                published
              </span>
            </>
          )
        }
      >
        <select
          aria-label="Filter by program"
          className="h-10 min-w-0 max-w-full rounded-lg border bg-card px-3 text-sm max-sm:w-full sm:max-w-64"
          value={program}
          onChange={(e) => setProgram(e.target.value)}
        >
          <option value="">All programs</option>
          {programs.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.title}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          className="h-10 rounded-lg border bg-card px-3 text-sm max-sm:w-full"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="published">Published ({publishedCount})</option>
          <option value="draft">Drafts ({draftCount})</option>
        </select>
      </PublishingTools>
      <Dialog
        open={showForm && (editing ? canUpdate : canCreate)}
        onOpenChange={(open) => {
          if (!saveMutation.isPending) setShowForm(open);
        }}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? 'Edit testimonial' : 'Add testimonial'}
            </DialogTitle>
            <DialogDescription>
              {editing
                ? 'Saving this review keeps its current publishing status.'
                : 'The review will appear on the selected program page when saved.'}
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              handleSave();
            }}
          >
            <fieldset
              disabled={saveMutation.isPending}
              className="min-w-0 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="min-w-0">
                  <label
                    htmlFor="review-program"
                    className="block text-sm font-medium mb-1"
                  >
                    Program *
                  </label>
                  <select
                    id="review-program"
                    required
                    value={form.program_slug}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, program_slug: e.target.value }))
                    }
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                  >
                    <option value="">Select program</option>
                    {editing &&
                      !programs.some(
                        (p) => p.slug === editing.program_slug
                      ) && (
                        <option value={editing.program_slug}>
                          {editing.program_slug}
                        </option>
                      )}
                    {programs.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="review-name"
                    className="block text-sm font-medium mb-1"
                  >
                    Student name *
                  </label>
                  <input
                    id="review-name"
                    required
                    value={form.student_name}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, student_name: e.target.value }))
                    }
                    maxLength={100}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
                    placeholder="e.g. Rahul Sharma"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="review-text"
                  className="block text-sm font-medium mb-1"
                >
                  Review *
                </label>
                <textarea
                  id="review-text"
                  required
                  value={form.review}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, review: e.target.value }))
                  }
                  maxLength={500}
                  rows={3}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground resize-none"
                  placeholder="Write the student's review..."
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  {form.review.length}/500 characters
                </p>
              </div>
              <div>
                <p className="text-sm font-medium">Rating</p>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, rating: s }))}
                      aria-label={s === 1 ? '1 star' : s + ' stars'}
                      aria-pressed={s === form.rating}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-md hover:bg-muted"
                    >
                      <Star
                        className={`w-6 h-6 ${s <= form.rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'}`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            </fieldset>
            <div className="flex flex-wrap gap-3">
              <Button
                type="submit"
                disabled={saveMutation.isPending}
                className="gap-2"
              >
                {saveMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {saveMutation.isPending
                  ? 'Saving…'
                  : editing
                    ? 'Save changes'
                    : 'Save review'}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={saveMutation.isPending}
                onClick={() => setShowForm(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <PublishingStatus
        view={view}
        loading={loading}
        error={error}
        retry={() => refetch()}
        empty={!matching.length}
        filtered={filtered}
        noun="reviews"
      />
      {matching.length > 0 && (
        <AdminRecords
          view={view}
          label="Testimonials"
          columns={['Student', 'Review', hasActions ? 'Actions' : 'Status']}
        >
          {matching.map((t) => (
            <AdminRecord
              key={t.id}
              view={view}
              heading={
                <header className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-[1_1_7rem]">
                    <h2 className="font-semibold">{t.student_name}</h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {programs.find((p) => p.slug === t.program_slug)?.title ??
                        t.program_slug}
                    </p>
                  </div>
                  {hasActions && statusBadge(t.is_published)}
                </header>
              }
              detail={
                <div className="space-y-2">
                  <div className="flex items-center gap-1">
                    <span className="sr-only">{t.rating} out of 5 stars</span>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        aria-hidden="true"
                        className={
                          s <= t.rating
                            ? 'h-4 w-4 fill-amber-400 text-amber-500'
                            : 'h-4 w-4 text-slate-300'
                        }
                      />
                    ))}
                  </div>
                  <blockquote className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                    “{t.review}”
                  </blockquote>
                </div>
              }
              actions={
                !hasActions ? (
                  statusBadge(t.is_published)
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    {canUpdate && (
                      <>
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => openEdit(t)}
                          aria-label={'Edit review from ' + t.student_name}
                          disabled={
                            togglePublishMutation.isPending ||
                            deleteMutation.isPending
                          }
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="outline"
                          className="flex-1 px-3"
                          disabled={
                            togglePublishMutation.isPending ||
                            deleteMutation.isPending
                          }
                          onClick={() =>
                            togglePublishMutation.mutate({
                              id: t.id,
                              current: t.is_published,
                            })
                          }
                        >
                          {t.is_published ? (
                            <>
                              <EyeOff /> Unpublish
                            </>
                          ) : (
                            <>
                              <Eye /> Publish
                            </>
                          )}
                        </Button>
                      </>
                    )}
                    {canDelete && (
                      <Button
                        variant="outline"
                        size="icon"
                        className="text-red-700 hover:bg-red-50 hover:text-red-800"
                        aria-label={'Delete review from ' + t.student_name}
                        onClick={() => setDeleteTarget(t)}
                        disabled={
                          deleteMutation.isPending ||
                          togglePublishMutation.isPending
                        }
                      >
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                )
              }
            />
          ))}
        </AdminRecords>
      )}
      <AlertDialog
        open={canDelete && !!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete testimonial?</AlertDialogTitle>
            <AlertDialogDescription>
              The review from {deleteTarget?.student_name} will be permanently
              removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending || !deleteTarget}
              onClick={(event) => {
                event.preventDefault();
                if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
              }}
            >
              {deleteMutation.isPending ? 'Deleting…' : 'Delete review'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/useToast';
import NewsImageUploader from './NewsImageUploader';
import { Tables } from '@/services/supabase/types';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';
import { dateInputValue, isCalendarDate } from '@/utils/adminDates';
import { usePublishingAccess } from './usePublishingAccess';

export type NewsRow = Omit<Tables<'news'>, 'created_by'>;
type NewsEditorForm = Pick<
  NewsRow,
  'title' | 'short_description' | 'date' | 'status' | 'image_url'
>;

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  editingNews?: NewsRow | null;
};

export default function NewsEditorModal(props: Props) {
  return props.open ? (
    <NewsEditor key={props.editingNews?.id ?? 'new'} {...props} />
  ) : null;
}

function NewsEditor({ onOpenChange, editingNews }: Props) {
  const { requireAccess } = usePublishingAccess('news');
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<NewsEditorForm>({
    defaultValues: {
      title: editingNews?.title ?? '',
      short_description: editingNews?.short_description ?? '',
      date: dateInputValue(editingNews?.date || new Date()),
      status: editingNews?.status || 'Draft',
      image_url: editingNews?.image_url ?? null,
    },
  });
  const imageUrl = useWatch({ control, name: 'image_url' });

  const mutation = useMutation({
    mutationFn: async (data: NewsEditorForm) => {
      requireAccess(editingNews ? 'update' : 'create');
      const { error } = editingNews
        ? await supabase
            .from('news')
            .update(data)
            .eq('id', editingNews.id)
            .select('id')
            .single()
        : await supabase.from('news').insert(data);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['news'] });
      toast({ title: editingNews ? 'News updated' : 'News created' });
      onOpenChange(false);
    },
    onError: (error) => {
      toast({
        title: 'Could not save news',
        description:
          mapSupabaseErrorToFriendly(error)?.message ||
          'Check your connection and try again.',
        variant: 'error',
      });
    },
  });
  const busy = mutation.isPending || uploading;

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
    >
      <DialogContent className="w-[95vw] max-w-2xl max-h-[92dvh] overflow-y-auto p-0">
        <DialogHeader className="px-4 pt-5 text-left sm:px-6">
          <DialogTitle className="pr-7 text-xl">
            {editingNews ? 'Edit news' : 'Add news'}
          </DialogTitle>
          <DialogDescription>
            Save a draft or publish an update on the website.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={handleSubmit((data) => {
            if (!busy) mutation.mutate(data);
          })}
          className="min-w-0 space-y-4"
        >
          <div className="grid gap-4 px-4 sm:grid-cols-2 sm:px-6">
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="news-title" className="text-sm font-medium">
                Title
              </label>
              <Input
                id="news-title"
                {...register('title', { required: 'Title is required' })}
                disabled={mutation.isPending}
                placeholder="News title"
              />
              {errors.title && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.title.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="news-summary" className="text-sm font-medium">
                Short description
              </label>
              <Textarea
                id="news-summary"
                {...register('short_description', {
                  required: 'Description is required',
                })}
                rows={3}
                disabled={mutation.isPending}
                placeholder="Brief description"
              />
              {errors.short_description && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.short_description.message}
                </p>
              )}
            </div>
            <div className="min-w-0 space-y-1.5">
              <label htmlFor="news-date" className="text-sm font-medium">
                Date
              </label>
              <Input
                id="news-date"
                type="date"
                required
                {...register('date', {
                  validate: (value) =>
                    isCalendarDate(value) || 'Choose a valid date.',
                })}
                disabled={mutation.isPending}
              />
              {errors.date && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.date.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <label htmlFor="news-status" className="text-sm font-medium">
                Status
              </label>
              <select
                id="news-status"
                {...register('status', { required: 'Choose a status' })}
                className="h-11 w-full rounded-xl border bg-background px-3 text-sm"
                disabled={mutation.isPending}
              >
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
              </select>
            </div>
            <div className="min-w-0 space-y-1.5 sm:col-span-2">
              <p className="text-sm font-medium">Cover image</p>
              <NewsImageUploader
                action={editingNews ? 'update' : 'create'}
                imageUrl={imageUrl}
                onUploadingChange={setUploading}
                disabled={mutation.isPending}
                onUpload={(url) =>
                  setValue('image_url', url || null, { shouldDirty: true })
                }
              />
            </div>
          </div>
          <div className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t bg-background px-4 py-3 sm:px-6">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {uploading
                ? 'Uploading…'
                : mutation.isPending
                  ? 'Saving…'
                  : editingNews
                    ? 'Save changes'
                    : 'Create news'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

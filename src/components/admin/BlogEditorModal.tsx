import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/hooks/useToast';
import BlogImageUploader from './BlogImageUploader';
import { supabase } from '@/services/supabase/client';
import { Tables } from '@/services/supabase/types';
import {
  dateInputTimestamp,
  dateInputValue,
  isCalendarDate,
} from '@/utils/adminDates';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';
import { usePublishingAccess } from './usePublishingAccess';

export type Blog = Omit<Tables<'blogs'>, 'created_by'>;

type BlogForm = {
  title: string;
  description: string;
  content: string;
  image_url: string;
  published_at: string;
};

type Props = {
  open: boolean;
  mode: 'create' | 'edit';
  blog?: Blog;
  onClose(): void;
};

export default function BlogEditorModal(props: Props) {
  return props.open ? (
    <BlogEditor key={props.blog?.id ?? 'new'} {...props} />
  ) : null;
}

function BlogEditor({ mode, blog, onClose }: Props) {
  const { requireAccess, isAdmin } = usePublishingAccess('blogs');
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<BlogForm>({
    defaultValues: {
      title: blog?.title ?? '',
      description: blog?.description ?? '',
      content: blog?.content ?? '',
      image_url: blog?.image_url ?? '',
      published_at: dateInputValue(blog?.published_at || new Date()),
    },
  });

  const imageUrl = useWatch({ control, name: 'image_url' });
  const save = useMutation({
    mutationFn: async (values: BlogForm) => {
      requireAccess(mode === 'edit' ? 'update' : 'create');
      const payload = {
        ...values,
        published_at: dateInputTimestamp(
          values.published_at,
          'start',
          blog?.published_at
        ),
      };
      if (mode === 'edit' && !blog?.id) throw new Error('No post selected.');
      const { error } =
        mode === 'edit'
          ? await supabase
              .from('blogs')
              .update(payload)
              .eq('id', blog.id)
              .select('id')
              .single()
          : await supabase
              .from('blogs')
              .insert({
                ...payload,
                ...(isAdmin ? { created_by: 'admin' } : {}),
              });
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        title: mode === 'create' ? 'Blog post created' : 'Blog post updated',
      });
      void queryClient.invalidateQueries({ queryKey: ['blogs'] });
      onClose();
    },
    onError: (error) => {
      toast({
        title: 'Could not save post',
        description:
          mapSupabaseErrorToFriendly(error)?.message ||
          'Check your connection and try again.',
        variant: 'error',
      });
    },
  });
  const busy = uploading || save.isPending;

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next && !busy) onClose();
      }}
    >
      <DialogContent className="w-[95vw] max-w-3xl max-h-[92dvh] overflow-y-auto p-0">
        <DialogHeader className="px-4 pt-5 text-left sm:px-6">
          <DialogTitle className="pr-7 text-xl">
            {mode === 'create' ? 'New blog post' : 'Edit blog post'}
          </DialogTitle>
          <DialogDescription>
            Posts appear on the public website when saved.
          </DialogDescription>
        </DialogHeader>
        <form
          className="min-w-0 space-y-4"
          onSubmit={handleSubmit((data) => {
            if (!busy) save.mutate(data);
          })}
        >
          <div className="grid gap-4 px-4 sm:grid-cols-[minmax(0,1fr)_12rem] sm:px-6">
            <div className="min-w-0 space-y-1.5">
              <label htmlFor="blog-title" className="text-sm font-medium">
                Title
              </label>
              <Input
                id="blog-title"
                {...register('title', { required: 'Title is required' })}
                disabled={save.isPending}
                placeholder="Blog title"
                maxLength={100}
                autoFocus
              />
              {errors.title && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.title.message}
                </p>
              )}
            </div>
            <div className="min-w-0 space-y-1.5">
              <label htmlFor="blog-published" className="text-sm font-medium">
                Publish date
              </label>
              <Input
                id="blog-published"
                type="date"
                {...register('published_at', {
                  validate: (value) =>
                    isCalendarDate(value) || 'Choose a valid date.',
                })}
                disabled={save.isPending}
                required
              />
              {errors.published_at && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.published_at.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="blog-description" className="text-sm font-medium">
                Description
              </label>
              <Input
                id="blog-description"
                {...register('description', {
                  required: 'Description is required',
                })}
                disabled={save.isPending}
                maxLength={220}
                placeholder="Short description"
              />
              {errors.description && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.description.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="blog-content" className="text-sm font-medium">
                Content
              </label>
              <Textarea
                id="blog-content"
                {...register('content', { required: 'Content is required' })}
                disabled={save.isPending}
                rows={6}
                placeholder="Full blog content"
              />
              {errors.content && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.content.message}
                </p>
              )}
            </div>
            <div className="min-w-0 space-y-1.5 sm:col-span-2">
              <p className="text-sm font-medium">Cover image</p>
              <BlogImageUploader
                action={mode === 'edit' ? 'update' : 'create'}
                url={imageUrl || ''}
                disabled={save.isPending}
                onUploadingChange={setUploading}
                onUpload={(url) =>
                  setValue('image_url', url, {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
              />
              <input
                type="hidden"
                {...register('image_url', { required: 'Image is required' })}
              />
              {errors.image_url && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.image_url.message}
                </p>
              )}
            </div>
          </div>
          <div className="sticky bottom-0 flex flex-wrap justify-end gap-2 border-t bg-background px-4 py-3 sm:px-6">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {uploading
                ? 'Uploading…'
                : save.isPending
                  ? 'Saving…'
                  : mode === 'create'
                    ? 'Create post'
                    : 'Save changes'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Loader2,
  Pencil,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/hooks/useToast';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';
import { usePublishingAccess } from '@/components/admin/usePublishingAccess';
import {
  captionLimit,
  galleryKey,
  normalizeCaption,
  saveGalleryCaption,
  updateGalleryCache,
  type GalleryImage,
} from './galleryImages';

interface Props {
  image: GalleryImage;
  edit: boolean;
  images: GalleryImage[];
  onNavigate: (image: GalleryImage) => void;
  onClose: () => void;
}

export default function GalleryPreviewDialog({
  image,
  edit,
  images,
  onNavigate,
  onClose,
}: Props) {
  const client = useQueryClient();
  const { supabase, canUpdate, requireAccess } = usePublishingAccess('gallery');
  const [showEditor, setShowEditor] = useState(edit);
  const editing = showEditor && canUpdate;
  const [caption, setCaption] = useState(image.caption ?? '');
  const [preview, setPreview] = useState<'loading' | 'ready' | 'failed'>(
    'loading'
  );
  const index = images.findIndex(({ id }) => id === image.id);
  const changed = normalizeCaption(caption) !== image.caption;
  const canSave = changed && caption.length <= captionLimit;
  const mutation = useMutation({
    mutationFn: async () => {
      requireAccess('update');
      return saveGalleryCaption(supabase, image, caption);
    },
    onSuccess: async (saved) => {
      await updateGalleryCache(client, (rows) =>
        rows.map((row) => (row.id === saved.id ? saved : row))
      );
      toast.success(saved.caption ? 'Caption saved.' : 'Caption removed.');
      onClose();
    },
    onError: () => {
      void client.invalidateQueries({ queryKey: galleryKey });
    },
  });

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) onClose();
      }}
    >
      <DialogContent
        className="max-h-[94dvh] max-w-3xl gap-3 overflow-y-auto rounded-xl p-4 sm:gap-4 sm:p-6"
        onInteractOutside={(event) => {
          if (editing && changed) event.preventDefault();
        }}
        onKeyDown={(event) => {
          if (editing || index < 0) return;
          if (event.key === 'ArrowLeft' && index > 0)
            onNavigate(images[index - 1]);
          if (event.key === 'ArrowRight' && index + 1 < images.length)
            onNavigate(images[index + 1]);
        }}
      >
        <DialogHeader className="pr-7 text-left">
          <DialogTitle>
            {editing ? 'Edit caption' : 'Image preview'}
          </DialogTitle>
          <DialogDescription className="[overflow-wrap:anywhere]">
            {editing
              ? 'This caption appears in the public gallery.'
              : image.caption || 'Untitled image'}
            {!editing && image.tag && ' #' + image.tag}
          </DialogDescription>
        </DialogHeader>
        <div className="relative grid min-h-24 place-items-center overflow-hidden rounded-lg bg-muted">
          {preview === 'loading' && (
            <Skeleton
              role="status"
              aria-label="Loading image"
              className="absolute inset-0 bg-slate-200"
            />
          )}
          {preview === 'failed' ? (
            <p
              role="status"
              className="flex items-center gap-2 p-4 text-sm text-muted-foreground"
            >
              <ImageOff className="h-5 w-5" /> Preview unavailable
            </p>
          ) : (
            <img
              src={image.image_url}
              alt={image.caption || 'Gallery preview'}
              decoding="async"
              className={
                editing
                  ? 'max-h-[38dvh] w-full object-contain'
                  : 'max-h-[62dvh] w-full object-contain'
              }
              onLoad={() => setPreview('ready')}
              onError={() => setPreview('failed')}
            />
          )}
        </div>
        {editing ? (
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (canSave && !mutation.isPending) mutation.mutate();
            }}
          >
            <label className="block space-y-1 text-sm font-medium">
              <span className="flex justify-between gap-2">
                Caption
                <span className="text-xs font-normal text-muted-foreground">
                  {caption.length}/{captionLimit}
                </span>
              </span>
              <Input
                autoFocus
                value={caption}
                maxLength={captionLimit}
                disabled={mutation.isPending}
                placeholder="Leave blank to remove the caption"
                onChange={(event) => {
                  setCaption(event.target.value);
                  if (mutation.isError) mutation.reset();
                }}
              />
            </label>
            {caption.length > captionLimit && (
              <p role="alert" className="text-sm text-destructive">
                Shorten the caption to {captionLimit} characters.
              </p>
            )}
            {mutation.isError && (
              <p role="alert" className="text-sm text-destructive">
                {mapSupabaseErrorToFriendly(mutation.error)?.message ||
                  (mutation.error instanceof Error
                    ? mutation.error.message
                    : 'Could not save the caption. Try again.')}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={mutation.isPending}
                onClick={() => {
                  if (edit) onClose();
                  else {
                    setShowEditor(false);
                    setCaption(image.caption ?? '');
                    mutation.reset();
                  }
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={!canSave || mutation.isPending}>
                {mutation.isPending && <Loader2 className="animate-spin" />}
                {mutation.isPending
                  ? 'Saving…'
                  : normalizeCaption(caption)
                    ? 'Save caption'
                    : 'Remove caption'}
              </Button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            {index >= 0 && images.length > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Previous image"
                  disabled={index === 0}
                  onClick={() => onNavigate(images[index - 1])}
                >
                  <ChevronLeft />
                </Button>
                <span
                  className="text-sm text-muted-foreground"
                  aria-live="polite"
                >
                  {index + 1} of {images.length}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Next image"
                  disabled={index >= images.length - 1}
                  onClick={() => onNavigate(images[index + 1])}
                >
                  <ChevronRight />
                </Button>
              </div>
            )}
            {canUpdate && (
              <Button className="ml-auto" onClick={() => setShowEditor(true)}>
                <Pencil /> Edit caption
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

import { useEffect, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, UploadCloud, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { supabase } from '@/services/supabase/client';
import { toast } from '@/hooks/useToast';
import { usePublishingAccess } from '@/components/admin/usePublishingAccess';
import {
  acceptedImageTypes,
  imageFileError,
  imageFileName,
  imageFormats,
} from '@/components/admin/publishingImages';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';
import {
  captionLimit,
  galleryFields,
  galleryKey,
  normalizeCaption,
  updateGalleryCache,
} from './galleryImages';

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function GalleryUploadDrawer({ open, onClose }: Props) {
  const { canCreate } = usePublishingAccess('gallery');
  const [selection, setSelection] = useState<{
    file: File;
    url: string;
  } | null>(null);
  const [ready, setReady] = useState(false);
  const [caption, setCaption] = useState('');
  const [tag, setTag] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  useEffect(
    () => () => {
      if (selection) URL.revokeObjectURL(selection.url);
    },
    [selection]
  );

  function chooseFile(file?: File) {
    if (uploading) return;
    const problem = file ? imageFileError(file) : null;
    setReady(false);
    setError(problem);
    setSelection(
      file && !problem ? { file, url: URL.createObjectURL(file) } : null
    );
  }

  function close() {
    setSelection(null);
    setReady(false);
    setError(null);
    setCaption('');
    setTag('');
    onClose();
  }

  async function handleUpload(event: FormEvent) {
    event.preventDefault();
    if (!canCreate || !selection || !ready || uploading) return;
    const { file } = selection;
    setError(null);
    setUploading(true);

    try {
      const path = 'gallery/' + imageFileName(file);
      const bucket = supabase.storage.from('gallery');
      const { error: uploadError } = await bucket.upload(path, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: false,
      });
      if (uploadError) throw uploadError;
      const { data: url } = bucket.getPublicUrl(path);
      if (!url?.publicUrl) throw new Error('Could not create an image URL.');

      const {
        data: created,
        error: insertError,
        status,
      } = await supabase
        .from('gallery_images')
        .insert({
          image_url: url.publicUrl,
          caption: normalizeCaption(caption),
          tag: tag.trim() || null,
        })
        .select(galleryFields)
        .single();
      if (insertError) {
        // Only remove this attempt's new file after a definite rejection.
        // A lost response can otherwise leave a published photo with a broken URL.
        if (status >= 400 && status < 500 && status !== 408) {
          await bucket.remove([path]);
        }
        throw insertError;
      }
      await updateGalleryCache(queryClient, (rows) => [
        created,
        ...rows.filter((row) => row.id !== created.id),
      ]);
      toast.success('Image uploaded.');
      close();
    } catch (error) {
      void queryClient.invalidateQueries({ queryKey: galleryKey });
      setError(
        mapSupabaseErrorToFriendly(error)?.message ||
          'Could not upload this image. Check your connection and try again.'
      );
    } finally {
      setUploading(false);
    }
  }

  return (
    <Dialog
      open={open && canCreate}
      onOpenChange={(next) => {
        if (!next && !uploading) close();
      }}
    >
      <DialogContent
        className="max-h-[94dvh] max-w-lg overflow-y-auto rounded-xl p-4 sm:p-6"
        onInteractOutside={(event) => {
          if (selection || caption || tag) event.preventDefault();
        }}
      >
        <DialogHeader className="pr-7 text-left">
          <DialogTitle>Upload image</DialogTitle>
          <DialogDescription>
            Add a photo to the public gallery.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleUpload} className="min-w-0 space-y-4">
          <div
            className="relative rounded-xl border border-dashed border-input bg-muted/40 text-center"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              if (uploading) return;
              if (event.dataTransfer.files.length !== 1) {
                setError('Choose one image at a time.');
                return;
              }
              chooseFile(event.dataTransfer.files[0]);
            }}
          >
            <label className="flex w-full cursor-pointer flex-col items-center gap-2 rounded-xl p-3 hover:bg-muted/70 focus-within:ring-2 focus-within:ring-ring">
              <input
                type="file"
                className="sr-only"
                accept={acceptedImageTypes}
                aria-label="Choose an image"
                disabled={uploading}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = '';
                  if (file) chooseFile(file);
                }}
              />
              {selection ? (
                <>
                  <img
                    key={selection.url}
                    src={selection.url}
                    alt="Selected image preview"
                    decoding="async"
                    className="h-[clamp(7rem,28dvh,16rem)] w-full rounded-lg object-contain"
                    onLoad={() => setReady(true)}
                    onError={() => {
                      chooseFile();
                      setError(
                        'This image could not be opened. Choose a different file.'
                      );
                    }}
                  />
                  <span className="max-w-full truncate text-xs text-muted-foreground">
                    {selection.file.name}
                  </span>
                  <span className="text-sm font-medium text-primary">
                    {ready ? 'Choose another image' : 'Preparing preview…'}
                  </span>
                </>
              ) : (
                <>
                  <UploadCloud className="mt-2 h-8 w-8 text-primary" />
                  <span className="text-sm font-semibold">
                    Choose an image or drop it here
                  </span>
                  <span className="mb-2 text-xs text-muted-foreground">
                    {imageFormats}
                  </span>
                </>
              )}
            </label>
            {selection && (
              <Button
                type="button"
                size="icon"
                variant="outline"
                className="absolute right-2 top-2"
                disabled={uploading}
                aria-label="Remove selected image"
                onClick={() => chooseFile()}
              >
                <X />
              </Button>
            )}
          </div>
          <label className="block space-y-1 text-sm font-medium">
            <span className="flex justify-between gap-2">
              Caption (optional)
              <span className="text-xs font-normal text-muted-foreground">
                {caption.length}/{captionLimit}
              </span>
            </span>
            <Input
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              maxLength={captionLimit}
              disabled={uploading}
            />
          </label>
          <label className="block space-y-1 text-sm font-medium">
            <span>Tag (optional)</span>
            <Input
              placeholder="One tag without spaces"
              value={tag}
              onChange={(event) =>
                setTag(event.target.value.replace(/\s/g, ''))
              }
              maxLength={20}
              disabled={uploading}
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-11"
              onClick={close}
              disabled={uploading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="h-11"
              disabled={!ready || uploading}
            >
              {uploading && <Loader2 className="animate-spin" />}
              {uploading ? 'Uploading…' : 'Upload image'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/services/supabase/client';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';
import {
  acceptedImageTypes,
  imageFileError,
  imageFileName,
  imageFormats,
} from './publishingImages';
import { usePublishingAccess } from './usePublishingAccess';

export interface ArticleUploadProps {
  action: 'create' | 'update';
  disabled?: boolean;
  onUpload: (url: string) => void;
  onUploadingChange?: (busy: boolean) => void;
}

export function ArticleImageUploader({
  url,
  bucket,
  action,
  disabled,
  onUpload,
  onUploadingChange,
}: ArticleUploadProps & {
  url?: string | null;
  bucket: 'blog-images' | 'news-images';
}) {
  const { canCreate, canUpdate } = usePublishingAccess(
    bucket === 'news-images' ? 'news' : 'blogs'
  );
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [failedUrl, setFailedUrl] = useState('');
  const locked =
    disabled || busy || !(action === 'create' ? canCreate : canUpdate);

  async function upload(file?: File) {
    if (!file || locked) return;
    const issue = imageFileError(file);
    setError(issue ?? '');
    if (issue) return;
    setBusy(true);
    onUploadingChange?.(true);
    try {
      // Reject damaged or mislabeled images before they reach public storage.
      const preview = new Image();
      preview.src = URL.createObjectURL(file);
      try {
        await preview.decode();
      } catch {
        setError('This image could not be opened. Choose a different file.');
        return;
      } finally {
        URL.revokeObjectURL(preview.src);
      }
      const storage = supabase.storage.from(bucket);
      const path =
        (bucket === 'news-images' ? 'news-images/' : '') + imageFileName(file);
      const { error } = await storage.upload(path, file, {
        cacheControl: '3600',
        contentType: file.type,
        upsert: false,
      });
      if (error) throw error;
      const { data } = storage.getPublicUrl(path);
      if (!data.publicUrl) throw new Error('Image URL unavailable');
      setFailedUrl('');
      onUpload(data.publicUrl);
    } catch (error) {
      setError(
        mapSupabaseErrorToFriendly(error)?.message ||
          'The image could not be uploaded. Try again.'
      );
    } finally {
      setBusy(false);
      onUploadingChange?.(false);
    }
  }

  return (
    <div className="min-w-0 space-y-2" aria-busy={busy}>
      {url &&
        (url === failedUrl ? (
          <p role="alert" className="text-sm text-destructive">
            Preview unavailable. Check the image or choose another file.
          </p>
        ) : (
          <img
            key={url}
            alt="Article cover preview"
            src={url}
            onError={() => setFailedUrl(url)}
            className="max-h-[min(38dvh,16rem)] w-full rounded-lg border bg-muted object-contain"
            decoding="async"
          />
        ))}
      <div className="flex flex-wrap gap-2">
        <input
          ref={input}
          type="file"
          accept={acceptedImageTypes}
          className="hidden"
          disabled={locked}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            void upload(file);
          }}
        />
        <Button
          type="button"
          variant="outline"
          className="h-auto min-h-11 flex-1 whitespace-normal border-dashed bg-slate-50 text-primary"
          onClick={() => input.current?.click()}
          disabled={locked}
          onDrop={(event) => {
            event.preventDefault();
            if (event.dataTransfer.files.length !== 1) {
              setError('Choose one image at a time.');
              return;
            }
            void upload(event.dataTransfer.files[0]);
          }}
          onDragOver={(event) => event.preventDefault()}
        >
          {busy ? <Loader2 className="animate-spin" /> : <ImagePlus />}
          {busy
            ? 'Uploading…'
            : url
              ? 'Replace image'
              : 'Choose or drop an image'}
        </Button>
        {url && (
          <Button
            variant="outline"
            type="button"
            className="h-11"
            disabled={locked}
            onClick={() => {
              setError('');
              onUpload('');
            }}
          >
            <Trash2 />
            Remove
          </Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{imageFormats}</p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/services/supabase/client';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';

export interface ArticleUploadProps {
  disabled?: boolean;
  onUpload: (url: string) => void;
  onUploadingChange?: (busy: boolean) => void;
}

export function ArticleImageUploader({
  url,
  bucket,
  disabled,
  onUpload,
  onUploadingChange,
}: ArticleUploadProps & {
  url?: string | null;
  bucket: 'blog-images' | 'news-images';
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [failedUrl, setFailedUrl] = useState('');
  const locked = disabled || busy;

  async function upload(file?: File) {
    if (!file || locked) return;
    setError('');
    if (
      !file.type.startsWith('image/') ||
      file.type === 'image/svg+xml' ||
      !file.size
    ) {
      setError(
        'Choose a photo in a supported format such as JPEG, PNG or WebP.'
      );
      return;
    }
    setBusy(true);
    onUploadingChange?.(true);
    try {
      const storage = supabase.storage.from(bucket);
      const extension = file.type.split('/')[1].replace(/[^a-z0-9]/gi, '');
      const path =
        (bucket === 'news-images' ? 'news-images/' : '') +
        crypto.randomUUID() +
        '.' +
        extension;
      const { error } = await storage.upload(path, file, {
        cacheControl: '3600',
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
          accept="image/*"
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
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

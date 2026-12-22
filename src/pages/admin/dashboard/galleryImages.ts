import type { QueryClient } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';
import type { Tables } from '@/services/supabase/types';

export const galleryKey = ['gallery_images'] as const;
export const galleryFields = 'id, image_url, caption, tag, created_at';
export type GalleryImage = Omit<Tables<'gallery_images'>, 'created_by'>;
export const captionLimit = 100;

// Use the accepted MIME type for storage paths, never a user-provided suffix.
export const imageExtensions = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/avif', 'avif'],
  ['image/gif', 'gif'],
]);

export function galleryFileError(file: Pick<File, 'type' | 'size'>) {
  if (!imageExtensions.has(file.type))
    return 'Choose a JPG, PNG, WebP, AVIF or GIF image.';
  if (!file.size) return 'This file is empty. Choose a different image.';
  if (file.size > 8 * 1024 * 1024)
    return 'Choose an image no larger than 8 MB.';
  return null;
}

// The filters and CSV export operate on the whole gallery. Fetch metadata in
// stable batches so the server's row limit doesn't hide older photos.
export async function fetchGalleryImages(signal: AbortSignal) {
  const images: GalleryImage[] = [];
  const batchSize = 1000;
  while (true) {
    const { data, error } = await supabase
      .from('gallery_images')
      .select(galleryFields)
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(images.length, images.length + batchSize - 1)
      .abortSignal(signal);
    if (error) throw error;
    if (!data?.length) break;
    images.push(...data);
    if (data.length < batchSize) break;
  }
  return images;
}

export function normalizeCaption(value: string) {
  return value.trim() || null;
}

export async function saveGalleryCaption(image: GalleryImage, value: string) {
  const caption = normalizeCaption(value);
  if (caption && caption.length > captionLimit) {
    throw new Error('Shorten the caption to ' + captionLimit + ' characters.');
  }
  const update = supabase
    .from('gallery_images')
    .update({ caption })
    .eq('id', image.id);
  // Another editor may have changed the same caption while this form was open.
  const guarded =
    image.caption === null
      ? update.is('caption', null)
      : update.eq('caption', image.caption);
  const { data, error } = await guarded.select(galleryFields).maybeSingle();
  if (error) throw error;
  if (!data) {
    throw new Error(
      'The image changed or is no longer editable. Refresh the gallery and try again.'
    );
  }
  return data;
}

export async function updateGalleryCache(
  client: QueryClient,
  apply: (images: GalleryImage[]) => GalleryImage[]
) {
  void client.invalidateQueries({ queryKey: ['gallery-images'] });
  await client.cancelQueries({ queryKey: galleryKey });
  if (!client.getQueryData(galleryKey)) {
    // An upload shortcut can complete before the first metadata page is ready.
    // Restart the read in that case instead of seeding a partial gallery.
    void client.invalidateQueries({ queryKey: galleryKey });
    return;
  }
  client.setQueryData<GalleryImage[]>(
    galleryKey,
    (images) => images && apply(images)
  );
}

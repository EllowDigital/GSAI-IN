export type SupabaseImageOptions = {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'origin' | 'webp' | 'avif';
  resize?: 'cover' | 'contain' | 'fill';
};

import { SUPABASE_URL } from '@/services/supabase/constants';

const DEFAULT_QUALITY = 72;

/**
 * Supabase only serves `/render/image` (on-the-fly resizing) on plans that
 * include image transformations; elsewhere it answers 403 and the browser
 * shows a broken image. Off unless the project opts in.
 */
const TRANSFORMS_ENABLED =
  import.meta.env.VITE_SUPABASE_IMAGE_TRANSFORMS === 'true';

const TRANSFORM_PARAMS = ['width', 'height', 'quality', 'format', 'resize'];

const OBJECT_PUBLIC_PREFIX = '/storage/v1/object/public/';
const RENDER_PUBLIC_PREFIX = '/storage/v1/render/image/public/';
const STORAGE_PREFIX = '/storage/v1/';

function toAbsoluteSupabaseUrl(rawUrl: string): URL | null {
  const value = rawUrl.trim();
  if (!value) return null;

  // Absolute URL.
  if (/^https?:\/\//i.test(value)) {
    try {
      return new URL(value);
    } catch {
      return null;
    }
  }

  // Relative storage API URLs.
  if (SUPABASE_URL && value.startsWith(STORAGE_PREFIX)) {
    try {
      return new URL(value, SUPABASE_URL);
    } catch {
      return null;
    }
  }

  if (SUPABASE_URL && value.startsWith('storage/v1/')) {
    try {
      return new URL(`/${value}`, SUPABASE_URL);
    } catch {
      return null;
    }
  }

  // Bucket/object paths like "gallery/file.jpg".
  if (SUPABASE_URL && !value.startsWith('/')) {
    try {
      return new URL(`${OBJECT_PUBLIC_PREFIX}${value}`, SUPABASE_URL);
    } catch {
      return null;
    }
  }

  return null;
}

function isSupabaseStorageUrl(url: URL): boolean {
  let configuredHost = '';
  try {
    configuredHost = SUPABASE_URL ? new URL(SUPABASE_URL).hostname : '';
  } catch {
    configuredHost = '';
  }

  const isSupabaseHost =
    url.hostname.endsWith('.supabase.co') ||
    (configuredHost !== '' && url.hostname === configuredHost);

  return (
    isSupabaseHost &&
    (url.pathname.startsWith(OBJECT_PUBLIC_PREFIX) ||
      url.pathname.startsWith(RENDER_PUBLIC_PREFIX))
  );
}

function toTransformEndpoint(url: URL): URL {
  if (url.pathname.startsWith(RENDER_PUBLIC_PREFIX)) {
    return new URL(url.toString());
  }

  if (url.pathname.startsWith(OBJECT_PUBLIC_PREFIX)) {
    const transformed = new URL(url.toString());
    transformed.pathname = transformed.pathname.replace(
      OBJECT_PUBLIC_PREFIX,
      RENDER_PUBLIC_PREFIX
    );
    return transformed;
  }

  return new URL(url.toString());
}

function toObjectEndpoint(url: URL): URL {
  const plain = new URL(url.toString());
  if (plain.pathname.startsWith(RENDER_PUBLIC_PREFIX)) {
    plain.pathname = plain.pathname.replace(
      RENDER_PUBLIC_PREFIX,
      OBJECT_PUBLIC_PREFIX
    );
  }
  TRANSFORM_PARAMS.forEach((param) => plain.searchParams.delete(param));
  return plain;
}

export function optimizeSupabaseImageUrl(
  rawUrl: string | null | undefined,
  options: SupabaseImageOptions = {}
): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';

  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  const resolvedUrl = toAbsoluteSupabaseUrl(trimmed);
  if (!resolvedUrl) return trimmed;

  try {
    const url = resolvedUrl;

    if (!isSupabaseStorageUrl(url)) {
      return url.toString();
    }

    if (!TRANSFORMS_ENABLED) {
      return toObjectEndpoint(url).toString();
    }

    const transformUrl = toTransformEndpoint(url);

    const {
      width,
      height,
      quality = DEFAULT_QUALITY,
      format = 'webp',
      resize = 'cover',
    } = options;

    // Clamp dimensions to Supabase render limits (avoid 400s).
    const clamp = (n: number) => Math.max(1, Math.min(2500, Math.round(n)));

    if (width) transformUrl.searchParams.set('width', String(clamp(width)));
    if (height) transformUrl.searchParams.set('height', String(clamp(height)));
    if (quality)
      transformUrl.searchParams.set(
        'quality',
        String(Math.max(20, Math.min(100, quality)))
      );
    if (format !== 'origin') transformUrl.searchParams.set('format', format);
    if (resize) transformUrl.searchParams.set('resize', resize);

    return transformUrl.toString();
  } catch {
    return trimmed;
  }
}

/**
 * Build a `srcSet` string for responsive images using the Supabase render
 * endpoint. Falls back to the raw URL when the source isn't on Supabase.
 */
export function buildSupabaseSrcSet(
  rawUrl: string | null | undefined,
  widths: number[],
  options: Omit<SupabaseImageOptions, 'width'> = {}
): string {
  if (!rawUrl || !TRANSFORMS_ENABLED) return '';
  return widths
    .map(
      (w) =>
        `${optimizeSupabaseImageUrl(rawUrl, { ...options, width: w })} ${w}w`
    )
    .filter(Boolean)
    .join(', ');
}

import { describe, expect, it } from 'vitest';
import { buildSupabaseSrcSet, optimizeSupabaseImageUrl } from './supabaseImage';

const OBJECT =
  'https://jddeuhrocglnisujixdt.supabase.co/storage/v1/object/public/gallery/a.jpg';
const RENDER =
  'https://jddeuhrocglnisujixdt.supabase.co/storage/v1/render/image/public/gallery/a.jpg?width=320&format=webp';

describe('supabase image urls without image transformations', () => {
  it('keeps the plain file url instead of the resizing endpoint', () => {
    expect(optimizeSupabaseImageUrl(OBJECT, { width: 800, height: 600 })).toBe(
      OBJECT
    );
  });

  it('turns a stored resizing url back into the plain file url', () => {
    expect(optimizeSupabaseImageUrl(RENDER)).toBe(OBJECT);
  });

  it('builds no srcset from resizing urls', () => {
    expect(buildSupabaseSrcSet(OBJECT, [320, 640])).toBe('');
  });
});

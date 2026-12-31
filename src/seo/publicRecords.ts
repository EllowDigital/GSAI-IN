import { BRAND, brandText } from './identity.ts';
export const sources = {
  news: {
    table: 'news',
    fields: 'id,title,short_description,date,image_url,status,created_by',
  },
  blog: {
    table: 'blogs',
    fields: 'id,title,description,content,image_url,published_at,created_by',
  },
  event: {
    table: 'events',
    fields:
      'id,title,description,date,from_date,end_date,image_url,tag,location',
  },
} as const;
export const detailPath =
  /^\/(news|event|blog)\/([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})\/?$/i;

// Keep edits in the public presentation layer. Do not mutate records used by the editor.
export function publicCopy<T>(row: T): T {
  if (!row || typeof row !== 'object') return row;
  const result: T = { ...row };
  for (const field of [
    'title',
    'name',
    'short_description',
    'description',
    'caption',
    'location',
    'location_text',
    'review',
    'created_by',
    'tag',
    'competition_name',
  ]) {
    const key = field as keyof T;
    const value = result[key];
    if (
      field === 'created_by' &&
      typeof value === 'string' &&
      /^(?:admin|[a-f0-9-]{36})$/i.test(value)
    ) {
      result[key] = BRAND as T[keyof T];
      continue;
    }
    if (typeof value === 'string')
      result[key] = value
        .split(/(<[^>]+>)/g)
        .map((part, i) => (i % 2 ? part : brandText(part)))
        .join('') as T[keyof T];
  }
  return result;
}

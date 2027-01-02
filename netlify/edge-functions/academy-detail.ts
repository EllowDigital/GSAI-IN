import { readPublicConfig } from '../../src/services/supabase/config.ts';
import { sources, detailPath } from '../../src/seo/publicRecords.ts';
import { detailPage } from '../../src/seo/metadata.ts';
import { CONTACT_FALLBACK } from '../../src/seo/identity.ts';
import {
  pageHtml,
  excludedHtml,
  escapeHtml,
  textBlocks,
  titleMarker,
} from '../../src/seo/html.ts';

type Context = { next(): Promise<Response> };
declare const Netlify: { env: { get(key: string): string | undefined } };

export const config = { path: ['/blog/:id', '/event/:id', '/news/:id'] };

// Read only the same public columns and published rows available to an anonymous browser.
// context.next() honours host redirects and supplies the same built application as SPA navigation.
export default async function handle(request: Request, context: Context) {
  if (!['GET', 'HEAD'].includes(request.method)) return context.next();
  const { pathname } = new URL(request.url);
  const shell = await context.next();
  if (!shell.ok || !shell.headers.get('content-type')?.includes('text/html'))
    return shell;
  const template = await shell.text();
  const headers = new Headers(shell.headers);
  for (const key of [
    'content-length',
    'content-encoding',
    'etag',
    'last-modified',
  ])
    headers.delete(key);
  headers.set('Cache-Control', 'no-store');
  const respond = (html: string, status = 200) =>
    new Response(request.method === 'HEAD' ? null : html, { status, headers });
  const missing = () => {
    headers.set('X-Robots-Tag', 'noindex');
    return respond(excludedHtml(template, 'Page not found'), 404);
  };
  const match = detailPath.exec(pathname);
  if (!match) return missing();
  const kind = match[1].toLowerCase() as keyof typeof sources;
  const id = match[2].toLowerCase();
  const { table, fields } = sources[kind];
  const env = Netlify.env;
  const { url, key, errors } = readPublicConfig({
    VITE_SUPABASE_URL: env.get('VITE_SUPABASE_URL'),
    VITE_SUPABASE_PUBLISHABLE_KEY: env.get('VITE_SUPABASE_PUBLISHABLE_KEY'),
    VITE_SUPABASE_ANON_KEY: env.get('VITE_SUPABASE_ANON_KEY'),
  });
  // A build-only configuration still has working client-side detail pages.
  if (
    errors.length ||
    (request.method !== 'HEAD' && !template.includes(titleMarker))
  )
    return respond(template);
  try {
    const endpoint = new URL('/rest/v1/' + table, url);
    const params = endpoint.searchParams;
    params.set('select', fields);
    params.set('id', 'eq.' + id);
    if (kind === 'news') params.set('status', 'ilike.published');
    if (kind === 'blog')
      params.set('published_at', 'lte.' + new Date().toISOString());
    const result = await fetch(endpoint, {
      headers: { apikey: key },
      signal: AbortSignal.timeout(6000),
    });
    if (!result.ok) throw new Error('Temporarily unavailable');
    const rows = await result.json();
    if (!Array.isArray(rows)) throw new Error('Unexpected public record');
    if (!rows.length) return missing();
    const row = rows[0];
    if (row.id !== id || !row.title) throw new Error('Invalid public record');
    const page = detailPage(kind, row);
    // The full public text, not just the search summary, is readable without scripts.
    const story = textBlocks(
      kind === 'blog'
        ? row.content || row.description
        : kind === 'news'
          ? row.short_description
          : row.description
    );
    const [parent, label] = {
      blog: ['/blogs', 'More training articles'],
      news: ['/news', 'More academy news'],
      event: ['/events', 'More academy events'],
    }[kind];
    const extra =
      (kind === 'event'
        ? '<p>' +
          escapeHtml(
            [page.start, page.end, page.location].filter(Boolean).join(' · ')
          ) +
          '</p>'
        : '') +
      story +
      '<p><a href="' +
      parent +
      '">' +
      label +
      '</a></p>';
    const body = pageHtml(
      template,
      page,
      env.get('VITE_ACADEMY_CONTACT_EMAIL')?.trim() || CONTACT_FALLBACK,
      extra
    );
    const data = JSON.stringify(row).replace(/</g, '\\u003c');
    return respond(
      body.replace(
        '</head>',
        () =>
          '<script id="academy-record" type="application/json">' +
          data +
          '</script></head>'
      )
    );
  } catch {
    // Let the app retry. Never turn a network outage into a permanent deletion.
    headers.set('Retry-After', '120');
    return respond(template, 503);
  }
}

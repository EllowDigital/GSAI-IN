// @vitest-environment node
import { readFileSync } from 'node:fs';
import { it, expect, vi, afterEach } from 'vitest';
import { programs } from '../src/constants/programsData';
import { pagePaths, staticPage, programPage } from '../src/seo/pages';
import {
  BRAND,
  ORIGIN,
  brandText,
  CONTACT_FALLBACK,
} from '../src/seo/identity';
import {
  detailPage,
  metadata,
  pageTitle,
  TITLE_LIMIT,
} from '../src/seo/metadata';
import { pageHtml, excludedHtml } from '../src/seo/html';
import { publicCopy } from '../src/seo/publicRecords';
import handle from '../netlify/edge-functions/academy-detail';

const template = readFileSync('index.html', 'utf8');
const pages = [...pagePaths.map(staticPage), ...programs.map(programPage)];
const row = {
  id: 'ff45ba9a-b070-49be-ad5c-90f83b7f7c62',
  title: 'GSAI summer programme',
  description: 'Learn karate with Ghatak Sports Academy.',
  date: '2026-03-02',
  published_at: '2026-03-02',
  location: 'GSAI Training Hall Indira Nagar Lucknow',
  content: '</script><script>bad()</script>',
};
afterEach(() => vi.unstubAllGlobals());

it('ships unique page-specific search and social metadata in the initial HTML', () => {
  const titles = new Set(),
    descriptions = new Set(),
    paths = new Set();
  for (const page of pages) {
    const meta = metadata(page, CONTACT_FALLBACK);
    const html = pageHtml(template, page, CONTACT_FALLBACK);
    expect(meta.canonical).toBe(ORIGIN + page.path);
    expect(meta.names['twitter:title']).toBe(meta.title);
    expect(meta.properties['og:url']).toBe(meta.canonical);
    expect(meta.title).toMatch(new RegExp(BRAND + '|GSAI'));
    expect(meta.title.length).toBeLessThanOrEqual(TITLE_LIMIT);
    expect(html.match(/rel="canonical"/g)).toHaveLength(1);
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html.match(/<h1>/g)).toHaveLength(1);
    // Readers that run no scripts also ignore <noscript>: the text sits in the app container.
    expect(html).toMatch(/<div id="root"><main[^>]*>.*<h1>.*<\/main><\/div>/s);
    expect(html.replace(/<noscript>.*?<\/noscript>/gs, '')).toContain('<h1>');
    expect(html).not.toMatch(
      /hreflang=|name="keywords"|noindex|aggregateRating|reviewRating|SearchAction/
    );
    const graph = JSON.parse(meta.json)['@graph'];
    expect(graph).toContainEqual(
      expect.objectContaining({ '@type': 'WebPage', url: meta.canonical })
    );
    expect(graph).toContainEqual(
      expect.objectContaining({
        '@type': 'SportsActivityLocation',
        name: BRAND,
      })
    );
    if (page.path !== '/')
      expect(graph).toContainEqual(
        expect.objectContaining({ '@type': 'BreadcrumbList' })
      );
    if (page.course)
      expect(graph).toContainEqual(
        expect.objectContaining({ '@type': 'Course', name: page.course.title })
      );
    titles.add(meta.title);
    descriptions.add(page.description);
    paths.add(page.path);
  }
  for (const values of [paths, titles, descriptions])
    expect(values.size).toBe(pages.length);
  const portal = excludedHtml(template, 'Account access');
  expect(portal).toContain('noindex');
  expect(portal).not.toContain('rel="canonical"');
});

it('keeps every page title within the length search results display', () => {
  expect(pageTitle({ path: '/about', heading: 'About Us' })).toBe(
    'About Us | ' + BRAND
  );
  expect(
    pageTitle({
      path: '/programs',
      heading: 'Martial Arts & Boxing Classes in Lucknow',
    })
  ).toBe('Martial Arts & Boxing Classes in Lucknow | GSAI');
  const long = pageTitle({
    path: '/news/x',
    heading:
      BRAND +
      ' Students Achieve Success at the 15th National Vovinam Championship 2026',
  });
  expect(long.length).toBeLessThanOrEqual(TITLE_LIMIT);
  expect(long).toMatch(/^GSAI Students Achieve Success .*…$/);
});

it('links every public page and the full article text without scripts', async () => {
  const html = pageHtml(template, staticPage('/about'), CONTACT_FALLBACK);
  for (const path of pagePaths)
    if (path !== '/about') expect(html).toContain('<a href="' + path + '">');
  const body =
    '<p>First paragraph about GSAI.</p><h2>Why it matters</h2><p>Second paragraph.</p>';
  const reply = await invoke('/blog/' + row.id, [{ ...row, content: body }])
    .reply;
  const detail = await reply.text();
  expect(detail).toContain('<p>First paragraph about ' + BRAND + '.</p>');
  expect(detail).toContain('<p>Second paragraph.</p>');
  expect(detail).toContain('<a href="/blogs">');
  expect(detail.match(/<h1>/g)).toHaveLength(1);
});

it('normalises visible academy names without changing URLs, identifiers or editor records', () => {
  expect(brandText('GHATAK SPORTS ACADEMY INDIA (GSAI)')).toBe(BRAND);
  expect(brandText(BRAND)).toBe(BRAND);
  const ref = 'https://example.org/GSAI gh at gsai@example.org GSAI-101';
  expect(brandText(ref)).toBe(ref);
  expect(publicCopy(row).title).toBe(BRAND + ' summer programme');
  expect(row.title).toBe('GSAI summer programme');
  expect(publicCopy({ caption: '<a href="/GSAI">GSAI</a>' }).caption).toBe(
    '<a href="/GSAI">' + BRAND + '</a>'
  );
});
function invoke(path: string, rows: (typeof row)[] = [row], status = 200) {
  const config: Record<string, string> = {
    VITE_SUPABASE_URL: 'https://academy.supabase.co',
    VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_public_example',
  };
  vi.stubGlobal('Netlify', { env: { get: (key: string) => config[key] } });
  const api = vi.fn(async (_url: URL) => Response.json(rows, { status }));
  vi.stubGlobal('fetch', api);
  const request = new Request(ORIGIN + path);
  return {
    api,
    reply: handle(request, {
      next: async () =>
        new Response(template, {
          headers: { 'content-type': 'text/html', etag: 'old' },
        }),
    }),
  };
}
it.each([
  ['blog', 'Article'],
  ['news', 'NewsArticle'],
  ['event', 'Event'],
])(
  'serves public %s metadata without query parameters or executable CMS content',
  async (kind, type) => {
    const path = '/' + kind + '/' + row.id;
    const { api, reply } = invoke(path + '?utm_source=test');
    const response = await reply;
    const html = await response.text();
    expect(response.status).toBe(200);
    expect(response.headers.has('etag')).toBe(false);
    expect(html).toContain('rel="canonical" href="' + ORIGIN + path + '"');
    expect(html).toContain('id="academy-record"');
    expect(html).not.toContain('<script>bad()');
    const graph = JSON.parse(
      html.match(/type="application\/ld\+json">(.+?)<\/script>/)![1]
    )['@graph'];
    expect(graph).toContainEqual(
      expect.objectContaining({ '@type': type, url: ORIGIN + path })
    );
    const params = api.mock.calls[0][0].searchParams;
    expect(params.get('id')).toBe('eq.' + row.id);
    if (kind === 'news') expect(params.get('status')).toBe('ilike.published');
    if (kind === 'blog') expect(params.get('published_at')).toMatch(/^lte\./);
  }
);
it('does not invent a venue or event dates', () => {
  for (const fields of [
    { date: '' },
    { location: 'TBD' },
    { end_date: '2025-01-02' },
  ]) {
    const page = detailPage('event', { ...row, ...fields });
    expect(metadata(page, CONTACT_FALLBACK).json).not.toContain(
      '"@type":"Event"'
    );
  }
});
it('separates missing pages from temporary outages', async () => {
  const invalid = invoke('/news/not-an-id');
  expect((await invalid.reply).status).toBe(404);
  expect(invalid.api).not.toHaveBeenCalled();
  const gone = await invoke('/blog/' + row.id, []).reply;
  expect(gone.status).toBe(404);
  expect(gone.headers.get('X-Robots-Tag')).toBe('noindex');
  const outage = await invoke('/blog/' + row.id, [], 503).reply;
  expect(outage.status).toBe(503);
  expect(outage.headers.has('Retry-After')).toBe(true);
});

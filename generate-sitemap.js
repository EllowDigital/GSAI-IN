import { execFileSync } from 'node:child_process';
import {
  existsSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { pathToFileURL } from 'node:url';
import { loadEnv } from 'vite';
import { createClient } from '@supabase/supabase-js';
import { SitemapStream, streamToPromise } from 'sitemap';
import { ORIGIN } from './src/seo/identity.ts';
import { pagePaths } from './src/seo/pages.ts';
import { detailPath } from './src/seo/publicRecords.ts';
import { programs } from './src/constants/programsData.ts';
import { readPublicConfig } from './src/services/supabase/config.ts';

const output = 'public/sitemap.xml';
const collections = [
  ['blog', 'blogs', 'id,published_at,updated_at,image_url'],
  ['news', 'news', 'id,created_at,image_url'],
  ['event', 'events', 'id,image_url'],
];

async function publicContent() {
  const { url, key, errors } = readPublicConfig(
    loadEnv('production', process.cwd(), 'VITE_')
  );
  if (errors.length) throw new Error('Public configuration unavailable');
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return Promise.all(
    collections.map(async ([kind, table, fields]) => {
      const rows = [];
      const size = 500;
      for (;;) {
        let query = client.from(table).select(fields);
        if (kind === 'blog')
          query = query.lte('published_at', new Date().toISOString());
        if (kind === 'news') query = query.ilike('status', 'published');
        const { data, error } = await query
          .order('id')
          .range(rows.length, rows.length + size - 1)
          .abortSignal(AbortSignal.timeout(9000))
          .retry(false);
        if (error) throw new Error('Public read failed for ' + table);
        rows.push(...data);
        if (data.length < size) return rows;
      }
    })
  );
}

function date(value) {
  const ms = Date.parse(value);
  if (Number.isFinite(ms) && ms <= Date.now())
    return new Date(ms).toISOString().slice(0, 10);
}

// Restrict the outage fallback to known public record paths. Always regenerate static routes.
export function cachedDetails(xml) {
  const records = [];
  for (const [block] of xml.matchAll(/<url>[\s\S]*?<\/url>/g)) {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1];
    if (!loc?.startsWith(ORIGIN + '/')) continue;
    const url = loc.slice(ORIGIN.length);
    if (!detailPath.test(url) || url.endsWith('/')) continue;
    const image = block
      .match(/<image:loc>(https:\/\/[^<]+)<\/image:loc>/)?.[1]
      ?.replaceAll('&amp;', '&');
    records.push({
      url,
      lastmod: url.startsWith('/event/')
        ? undefined
        : date(block.match(/<lastmod>([^<]+)/)?.[1]),
      image,
    });
  }
  return records;
}

export function publicDetails(data) {
  return collections.flatMap(([kind], i) =>
    data[i]
      .map((row) => ({
        url: '/' + kind + '/' + row.id,
        // The events table has dates for the event itself, not the last page edit.
        lastmod:
          kind === 'event'
            ? undefined
            : date(row.updated_at) ||
              date(row.published_at) ||
              date(row.created_at),
        image: row.image_url,
      }))
      .filter((row) => detailPath.test(row.url))
  );
}

// Git records content changes. The build clock and a fresh checkout's file timestamps do not.
function contentDates() {
  const dates = new Map();
  const folder = 'src/pages/public/';
  const files = readdirSync(folder)
    .filter((f) => f.endsWith('Page.tsx'))
    .map((f) => folder + f);
  files.push(
    'src/constants/programsData.ts',
    'src/seo/pages.ts',
    'src/components/home/faqData.ts'
  );
  try {
    const log = execFileSync(
      'git',
      ['log', '--format=@%cs', '--name-only', '--', ...files],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    );
    let day;
    for (const line of log.split(/\r?\n/)) {
      if (line.startsWith('@')) day = date(line.slice(1));
      else if (line && day && !dates.has(line)) dates.set(line, day);
    }
    const changes = execFileSync(
      'git',
      ['status', '--porcelain', '--untracked-files=all', '--', ...files],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    );
    for (const line of changes.split(/\r?\n/)) {
      const file = line.slice(3);
      if (files.includes(file) && existsSync(file))
        dates.set(file, date(statSync(file).mtime.toISOString()));
    }
  } catch {
    /* Archive builds may lack Git history. Omit uncertain dates. */
  }
  const latest = (...paths) =>
    [...paths, 'src/seo/pages.ts']
      .map((file) => dates.get(file))
      .filter(Boolean)
      .sort()
      .at(-1);
  const map = new Map();
  for (const file of files) {
    const route = readFileSync(file, 'utf8').match(/<Seo page="([^"]+)"/)?.[1];
    if (route)
      map.set(
        route,
        latest(
          file,
          ...(route === '/faq' ? ['src/components/home/faqData.ts'] : [])
        )
      );
  }
  const programDate = latest(
    'src/constants/programsData.ts',
    folder + 'ProgramDetailPage.tsx'
  );
  for (const p of programs) map.set('/programs/' + p.slug, programDate);
  return map;
}

export async function generateSitemap(loadContent = publicContent) {
  let records;
  try {
    records = publicDetails(await loadContent());
  } catch {
    records = cachedDetails(
      existsSync(output) ? readFileSync(output, 'utf8') : ''
    );
    console.warn(
      'Public data unavailable. Retained ' +
        records.length +
        ' previous detail URLs.'
    );
  }
  const days = contentDates();
  const entries = [
    ...pagePaths,
    ...programs.map((p) => '/programs/' + p.slug),
  ].map((url) => ({ url, lastmod: days.get(url) }));
  const stream = new SitemapStream({
    hostname: ORIGIN,
    lastmodDateOnly: true,
    xmlns: { news: false, xhtml: false, video: false, image: true },
  });
  const xml = streamToPromise(stream);
  const seen = new Set();
  for (const { url, lastmod, image } of [
    ...entries,
    ...records.sort((a, b) => a.url.localeCompare(b.url)),
  ]) {
    if (seen.has(url)) continue;
    seen.add(url);
    const img = image?.startsWith('https://') ? [{ url: image }] : undefined;
    stream.write({ url, lastmod, img });
  }
  stream.end();
  writeFileSync(
    output,
    (await xml)
      .toString()
      .replaceAll('<url>', '\n  <url>')
      .replace('</urlset>', '\n</urlset>\n')
  );
  console.log('Sitemap contains ' + seen.size + ' unique public URLs.');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  await generateSitemap();

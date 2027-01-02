import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';
import { programs } from './src/constants/programsData';
import { faqs } from './src/components/home/faqData';
import { pagePaths, staticPage, programPage, type Page } from './src/seo/pages';
import {
  pageHtml,
  excludedHtml,
  escapeHtml,
  titleMarker,
} from './src/seo/html';
import { CONTACT_FALLBACK } from './src/seo/identity';
import { publicCopy } from './src/seo/publicRecords';
import { readPublicConfig } from './src/services/supabase/config';

type Kind = 'blog' | 'news' | 'event';
type Listings = Partial<Record<Kind, { id: string; title: string }[]>>;
const listings: Record<string, [Kind, string, string, string]> = {
  '/blogs': ['blog', 'blogs', 'published_at.desc', 'Latest articles'],
  '/news': ['news', 'news', 'date.desc', 'Latest news'],
  '/events': ['event', 'events', 'date.desc', 'Academy events'],
};

// Listing pages link to each published record, so search engines reach them without scripts.
async function publicListings(
  env: Record<string, string | undefined>
): Promise<Listings> {
  const { url, key, errors } = readPublicConfig(env);
  const found: Listings = {};
  if (errors.length) return found;
  await Promise.all(
    Object.values(listings).map(async ([kind, table, order]) => {
      try {
        const endpoint = new URL('/rest/v1/' + table, url);
        const params = endpoint.searchParams;
        params.set('select', 'id,title');
        params.set('order', order);
        params.set('limit', '200');
        if (kind === 'news') params.set('status', 'ilike.published');
        if (kind === 'blog')
          params.set('published_at', 'lte.' + new Date().toISOString());
        const result = await fetch(endpoint, {
          headers: { apikey: key },
          signal: AbortSignal.timeout(9000),
        });
        const rows = result.ok ? await result.json() : [];
        if (Array.isArray(rows))
          found[kind] = rows.filter((row) => row?.id && row?.title);
      } catch {
        /* The pages still build. Visitors get the live list from the app. */
      }
    })
  );
  return found;
}

function extraContent(page: Page, records: Listings = {}) {
  const listing = listings[page.path];
  if (listing) {
    const rows = records[listing[0]] ?? [];
    return rows.length
      ? '<h2>' +
          listing[3] +
          '</h2><ul>' +
          rows
            .map(
              (row) =>
                '<li><a href="/' +
                listing[0] +
                '/' +
                encodeURIComponent(row.id) +
                '">' +
                escapeHtml(publicCopy(row).title) +
                '</a></li>'
            )
            .join('') +
          '</ul>'
      : '';
  }
  if (page.course) {
    const p = page.course;
    return (
      '<h2>Training and class times</h2><p>' +
      escapeHtml(p.fullDescription) +
      '</p><p>' +
      escapeHtml([p.ageGroup, p.duration, p.schedule].join(' · ')) +
      '</p>'
    );
  }
  if (page.path === '/faq')
    return faqs
      .map(
        (f) =>
          '<h2>' +
          escapeHtml(f.question) +
          '</h2><p>' +
          escapeHtml(f.answer) +
          '</p>'
      )
      .join('');
  if (
    page.path === '/' ||
    page.path === '/programs' ||
    page.path === '/locations/lucknow'
  )
    return (
      '<h2>Training programs</h2><ul>' +
      programs
        .map(
          (p) =>
            '<li><a href="/programs/' +
            p.slug +
            '">' +
            escapeHtml(p.title) +
            '</a> — ' +
            escapeHtml(p.desc) +
            '</li>'
        )
        .join('') +
      '</ul>'
    );
  if (page.path === '/enroll')
    return '<p>Have your contact details, Aadhaar number and program choice ready.</p><noscript><p>Enable JavaScript to use the online form or call the academy for help applying.</p></noscript>';
  return '';
}

export function publicPages(
  email = CONTACT_FALLBACK,
  env: Record<string, string | undefined> = {}
): Plugin {
  return {
    name: 'academy-public-pages',
    apply: 'build',
    enforce: 'post',
    async writeBundle(options, bundle) {
      const records = await publicListings(env);
      const dir = options.dir || 'dist';
      const template = readFileSync(join(dir, 'index.html'), 'utf8');
      if (
        !template.includes(titleMarker) ||
        !template.includes('<div id="root"></div>')
      )
        throw new Error('Missing public HTML template markers');
      const save = (name: string, doc: string) => {
        const target = join(dir, name + '.html');
        mkdirSync(dirname(target), { recursive: true });
        writeFileSync(target, doc);
      };
      // Start the route's lazy chunk with the app shell, without loading other pages.
      const entries = new Map<string, string>();
      for (const chunk of Object.values(bundle)) {
        if (
          chunk.type !== 'chunk' ||
          !chunk.facadeModuleId?.includes('/src/pages/public/')
        )
          continue;
        const url =
          chunk.name === 'HomePageWrapper'
            ? '/'
            : chunk.name === 'ProgramDetailPage'
              ? '/programs/:slug'
              : readFileSync(chunk.facadeModuleId, 'utf8').match(
                  /<Seo page="([^"]+)"/
                )?.[1];
        if (url) entries.set(url, chunk.fileName);
      }
      for (const page of [
        ...pagePaths.map(staticPage),
        ...programs.map(programPage),
      ]) {
        const entry = entries.get(page.course ? '/programs/:slug' : page.path);
        let hints = entry
          ? '<link rel="modulepreload" crossorigin href="/' + entry + '">'
          : '';
        if (page.path === '/')
          hints +=
            '<link rel="preload" as="image" imagesrcset="/assets/hero/karate-960.webp 960w, /assets/hero/karate-1902.webp 1902w" imagesizes="(max-width: 640px) 190vw, 100vw" fetchpriority="high">';
        save(
          page.path.slice(1) || 'index',
          pageHtml(
            template.replace('</head>', hints + '</head>'),
            page,
            email,
            extraContent(page, records)
          )
        );
      }
      save('404', excludedHtml(template, 'Page not found'));
      save('portal', excludedHtml(template, 'Account access'));
      // The edge handler looks up the public record on each direct detail request.
      save('detail', template);
    },
  };
}

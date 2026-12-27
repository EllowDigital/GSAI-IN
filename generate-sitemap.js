import { pathToFileURL } from 'node:url';
import dotenv from 'dotenv';
import { readFileSync, readdirSync, writeFileSync } from 'fs';
import { SitemapStream, streamToPromise } from 'sitemap';
import { createClient } from '@supabase/supabase-js';
import { performance } from 'perf_hooks';

dotenv.config({ path: '.env.local' });
dotenv.config();

// ---------------------- Logger Utility --------------------
const Logger = {
  info: (msg) => console.log(`\x1b[36m[INFO]\x1b[0m ${msg}`),
  success: (msg) => console.log(`\x1b[32m[SUCCESS]\x1b[0m ${msg}`),
  warn: (msg) => console.warn(`\x1b[33m[WARN]\x1b[0m ${msg}`),
  error: (msg) => console.error(`\x1b[31m[ERROR]\x1b[0m ${msg}`),
  timer: (label, start) => {
    const duration = (performance.now() - start).toFixed(2);
    console.log(`\x1b[90m   ↳ ${label}: ${duration}ms\x1b[0m`);
  },
};

// ---------------------- Hostname Logic --------------------
// Normalize hosts (no trailing slash, lowercase) and compare
const PRIMARY_HOST = 'https://ghataksportsacademy.com';
const FALLBACK_HOSTS = [PRIMARY_HOST];

// Keep simple hostnames here (no protocol, no trailing slash)
const placeholderHosts = new Set([
  'yourdomain.com',
  'example.com',
  'localhost',
  '127.0.0.1',
]);

const ensureAbsolute = (value) => {
  if (!value || !value.trim()) return FALLBACK_HOSTS[0];
  const trimmed = value.trim();
  const withProto = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  return withProto.replace(/\/$/, '');
};

const candidateHost = ensureAbsolute(
  process.env.SITE_URL ||
    process.env.CANONICAL_URL ||
    process.env.URL ||
    process.env.DEPLOY_PRIME_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    FALLBACK_HOSTS[0]
).toLowerCase();

const normalizedHost = candidateHost; // already lowercased and trimmed
const allowedHosts = new Set(
  FALLBACK_HOSTS.map((host) => host.toLowerCase().replace(/\/$/, ''))
);
const hostWithoutProtocol = normalizedHost.replace(/^https?:\/\//, '');

const hostname =
  placeholderHosts.has(hostWithoutProtocol) || !allowedHosts.has(normalizedHost)
    ? FALLBACK_HOSTS[0]
    : normalizedHost;

// ---------------------- Supabase Setup --------------------
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY =
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

let supabase = null;

const initSupabase = async () => {
  const start = performance.now();
  Logger.info('Initializing Supabase connection...');

  try {
    if (
      !SUPABASE_URL ||
      !SUPABASE_KEY ||
      /example\.supabase\.co/i.test(SUPABASE_URL)
    ) {
      throw new Error('Missing or Invalid Supabase Credentials');
    }

    supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
      db: { schema: 'public' },
      auth: { persistSession: false }, // Optimization for server-side scripts
    });

    Logger.success('Supabase client configured');
    Logger.timer('Connection Time', start);
    return true;
  } catch (err) {
    Logger.error(`Supabase connection failed: ${err.message}`);
    return false;
  }
};

// ---------------------- Static Pages ----------------------
// Note: Fragment identifiers (e.g. /#about) are removed as they're not separate crawlable resources
// Note: The sitemap library rounds priorities to 1 decimal place

const defaultImageMeta = [
  {
    url: `${hostname}/assets/images/social-preview.png`,
    caption: 'Ghatak Sports Academy India - Martial Arts Training',
    title: 'Ghatak Sports Academy India - Premier Martial Arts Academy',
    geoLocation: 'Lucknow, Uttar Pradesh, India',
    license: `${hostname}/terms`,
  },
];

// ---------------------- Helpers ---------------------------
const toISODate = (val) => {
  try {
    const d = val ? new Date(val) : new Date();
    return Number.isNaN(d.getTime())
      ? new Date().toISOString()
      : d.toISOString();
  } catch {
    return new Date().toISOString();
  }
};

// Tries to find a valid image column, else returns default
const resolveImage = (row) => {
  const candidates = ['image_url'];
  for (const c of candidates) {
    if (row[c]) {
      return [
        {
          url: row[c],
          caption: row.title || 'GSAI Image',
          title: row.title || 'GSAI',
        },
      ];
    }
  }
  return defaultImageMeta;
};

const resolveTimestamp = (row, candidates = []) => {
  if (!row) return new Date().toISOString();
  for (const c of candidates) {
    if (row[c]) return row[c];
  }
  return new Date().toISOString();
};

const staticRouteDefaults = {
  changefreq: 'weekly',
  priority: 0.6,
};

const staticRouteOverrides = {
  '/': { changefreq: 'weekly', priority: 1.0 },
  '/programs': { changefreq: 'weekly', priority: 0.8 },
  '/events': { changefreq: 'daily', priority: 0.8 },
  '/news': { changefreq: 'daily', priority: 0.7 },
  '/blogs': { changefreq: 'daily', priority: 0.7 },
  '/gallery': { changefreq: 'weekly', priority: 0.6 },
  '/competitions': { changefreq: 'weekly', priority: 0.7 },
  '/locations/lucknow': { changefreq: 'monthly', priority: 0.5 },
  '/enroll': { changefreq: 'weekly', priority: 1.0 },
  '/contact': { changefreq: 'weekly', priority: 0.6 },
  '/corporate': { changefreq: 'weekly', priority: 0.5 },
  '/privacy': { changefreq: 'yearly', priority: 0.3 },
  '/terms': { changefreq: 'yearly', priority: 0.3 },
};

const shouldIncludeStaticRoute = (url) => {
  if (!url || !url.startsWith('/')) return false;
  if (url.includes('*') || url.includes(':')) return false;
  if (/^\/(admin|student|cms)(\/|$)/.test(url)) return false;
  if (
    ['/event', '/event/', '/pages/privacy.html', '/pages/terms.html'].includes(
      url
    )
  )
    return false;
  return true;
};

const getAppStaticRouteEntries = () => {
  const appRoutesPath = './src/App.tsx';

  try {
    const source = readFileSync(appRoutesPath, 'utf8');
    const routeRegex = /path="([^"]+)"/g;
    const paths = [...source.matchAll(routeRegex)]
      .map((match) => match[1])
      .filter(shouldIncludeStaticRoute);

    const uniquePaths = [...new Set(paths)];
    return uniquePaths.map((url) => ({
      url,
      ...staticRouteDefaults,
      ...(staticRouteOverrides[url] || {}),
    }));
  } catch (err) {
    Logger.warn(
      `Could not auto-discover routes from ${appRoutesPath}: ${err.message}`
    );
    return [];
  }
};

const getPublicHtmlPageEntries = () => {
  const publicPagesPath = './public/pages';

  try {
    const pages = readdirSync(publicPagesPath, { withFileTypes: true })
      .filter(
        (entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.html')
      )
      .map((entry) => `/pages/${entry.name}`)
      .filter(
        (url) => url !== '/pages/success.html' && shouldIncludeStaticRoute(url)
      );

    const uniquePages = [...new Set(pages)];
    return uniquePages.map((url) => ({
      url,
      changefreq: 'yearly',
      priority: 0.3,
    }));
  } catch (err) {
    Logger.warn(
      `Could not auto-discover public HTML pages from ${publicPagesPath}: ${err.message}`
    );
    return [];
  }
};

const getProgramPageEntries = () => {
  const programsDataPath = './src/constants/programsData.ts';

  try {
    const source = readFileSync(programsDataPath, 'utf8');
    const slugRegex = /slug:\s*'([^']+)'/g;
    const slugs = [...source.matchAll(slugRegex)]
      .map((match) => match[1])
      .filter(Boolean);

    const uniqueSlugs = [...new Set(slugs)];
    return uniqueSlugs.map((slug) => ({
      url: `/programs/${slug}`,
      changefreq: 'weekly',
      priority: 0.7,
    }));
  } catch (err) {
    Logger.warn(
      `Could not read program slugs from ${programsDataPath}: ${err.message}`
    );
    return [];
  }
};

async function fetchCollection({ table, select, filters = [], orderBy }) {
  const rows = [];
  const size = 500;
  for (;;) {
    let read = supabase.from(table).select(select);
    for (const { column, value, operator } of filters)
      read = read[operator](column, value);
    const { data, error } = await read
      .order(orderBy.column, { ascending: false })
      .order('id', { ascending: false })
      .range(rows.length, rows.length + size - 1)
      .abortSignal(AbortSignal.timeout(10000));
    if (error) throw new Error('Could not load ' + table + '.');
    rows.push(...data);
    if (data.length < size) return rows;
  }
}

async function publicContent() {
  if (!(await initSupabase())) throw new Error('No public connection.');
  return Promise.all([
    fetchCollection({
      table: 'blogs',
      select: 'id, published_at, title, image_url',
      filters: [
        {
          column: 'published_at',
          operator: 'lte',
          value: new Date().toISOString(),
        },
      ],
      orderBy: { column: 'published_at', ascending: false },
    }),
    fetchCollection({
      table: 'news',
      select: 'id, date, status, title, image_url',
      filters: [{ column: 'status', value: 'published', operator: 'ilike' }],
      orderBy: { column: 'date', ascending: false },
    }),
    fetchCollection({
      table: 'events',
      select: 'id, from_date, date, end_date, title, image_url',
      orderBy: { column: 'from_date', ascending: false },
    }),
  ]);
}

export async function generateSitemap(loadContent = publicContent) {
  const scriptStart = performance.now();
  let content;
  try {
    content = await loadContent();
  } catch (error) {
    // An unavailable API must not erase public detail pages from an existing sitemap.
    let previous = '';
    try {
      previous = readFileSync('./public/sitemap.xml', 'utf8');
    } catch {
      /* first build */
    }
    if (
      previous.includes('<loc>' + hostname + '/') &&
      previous.includes('</urlset>')
    ) {
      Logger.warn(error.message + ' Keeping the last generated sitemap.');
      return;
    }
    Logger.warn('Building static and programme routes only.');
    content = [[], [], []];
  }
  const [blogs, news, events] = content;
  try {
    const sitemap = new SitemapStream({ hostname });

    const appStaticPages = getAppStaticRouteEntries();
    const publicHtmlPages = getPublicHtmlPageEntries();
    const staticPages = [...appStaticPages, ...publicHtmlPages].filter(
      (page, index, arr) => index === arr.findIndex((p) => p.url === page.url)
    );

    // 2. Static Pages
    staticPages.forEach((p) =>
      sitemap.write({
        ...p,
        lastmod: toISODate(),
        img: defaultImageMeta,
      })
    );

    // Program detail pages (/programs/:slug)
    const programPages = getProgramPageEntries();
    programPages.forEach((p) =>
      sitemap.write({
        ...p,
        lastmod: toISODate(),
        img: defaultImageMeta,
      })
    );

    // 4. Write Streams

    // Blogs
    blogs.forEach((b) => {
      const url = b.id;
      if (url)
        sitemap.write({
          url: `/blog/${url}`,
          changefreq: 'weekly',
          priority: 0.8,
          lastmod: toISODate(resolveTimestamp(b, ['published_at'])),
          img: resolveImage(b),
        });
    });

    // News
    news.forEach((n) => {
      const url = n.id;
      if (url)
        sitemap.write({
          url: `/news/${url}`,
          changefreq: 'weekly',
          priority: 0.8,
          lastmod: toISODate(resolveTimestamp(n, ['date'])),
          img: resolveImage(n),
        });
    });

    // Events
    events.forEach((e) => {
      const url = e.id;
      if (url)
        sitemap.write({
          url: `/event/${url}`,
          changefreq: 'daily',
          priority: 0.9,
          lastmod: toISODate(
            resolveTimestamp(e, ['from_date', 'date', 'end_date'])
          ),
          img: resolveImage(e),
        });
    });

    sitemap.end();
    const xml = await streamToPromise(sitemap);
    writeFileSync('./public/sitemap.xml', xml.toString());

    console.log(''); // Spacer
    Logger.success('Sitemap Generated Successfully!');

    const staticCount = staticPages.length;
    const programCount = programPages.length;
    const totalUrls =
      staticCount + programCount + blogs.length + news.length + events.length;

    console.log(`----------------------------------------`);
    console.log(`   • Total URLs     : ${totalUrls}`);
    console.log(`   • Static Pages   : ${staticCount}`);
    console.log(`   • Program Pages  : ${programCount}`);
    console.log(`   • Dynamic Blogs  : ${blogs.length}`);
    console.log(`   • Dynamic News   : ${news.length}`);
    console.log(`   • Dynamic Events : ${events.length}`);
    Logger.timer('Total Execution Time', scriptStart);
    console.log(`----------------------------------------`);
  } catch (err) {
    Logger.error(`Critical Error: ${err?.message || err}`);
    process.exit(1);
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  await generateSitemap();

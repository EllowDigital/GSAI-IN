import {
  BRAND,
  ORIGIN,
  STREET,
  ADDRESS,
  PHONE,
  brandText,
} from './identity.ts';
import type { Page } from './pages.ts';

type Row = {
  id: string;
  title: string;
  description?: string | null;
  short_description?: string | null;
  image_url?: string | null;
  location?: string | null;
  published_at?: string | null;
  date?: string | null;
  from_date?: string | null;
  end_date?: string | null;
};

function plain(text: string) {
  return brandText(
    text
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

export function detailPage(kind: NonNullable<Page['detail']>, row: Row): Page {
  const heading = plain(row.title);
  const summary = plain(row.short_description || row.description || '');
  const brief =
    summary.length > 165
      ? summary
          .slice(0, 162)
          .replace(/\s+\S*$/, '')
          .replace(/[ ,.:;]+$/, '') + '…'
      : summary ||
        heading +
          ' — ' +
          {
            blog: 'Training stories',
            news: 'Academy news',
            event: 'Event information',
          }[kind] +
          ' from ' +
          BRAND +
          '.';
  // Avoid cutting the official name in half at the snippet boundary.
  const description = brief.replace(
    /\s*Ghatak(?: Sports(?: Academy)?)?…$/i,
    '…'
  );
  return {
    path: '/' + kind + '/' + row.id,
    heading,
    description,
    detail: kind,
    image: row.image_url || undefined,
    imageAlt: heading,
    published:
      kind === 'blog'
        ? row.published_at
        : kind === 'news'
          ? row.date
          : undefined,
    start: row.from_date || row.date,
    end: row.end_date,
    location: row.location ? plain(row.location) : undefined,
  };
}

const parents: Record<string, [string, string]> = {
  programs: ['Programs', '/programs'],
  blog: ['Blog', '/blogs'],
  news: ['News', '/news'],
  event: ['Events', '/events'],
};

function date(value?: string | null) {
  if (
    !value ||
    !/^\d{4}-\d\d-\d\d(?:T.*)?$/.test(value) ||
    !Number.isFinite(Date.parse(value))
  )
    return;
  return value;
}

function socialImage(page: Page) {
  if (page.image) {
    try {
      const url = new URL(page.image, ORIGIN);
      if (url.protocol === 'https:' && !url.username && !url.password)
        return [url.href, page.imageAlt || page.heading];
    } catch {
      /* Fall back to an academy photo. */
    }
  }
  const images: Record<string, [string, string]> = {
    '/': [
      'hero/karate-1902.webp',
      'Karate practitioner extending a straight punch',
    ],
    '/programs/karate': [
      'training/class-756.webp',
      'Karate instructor demonstrating a stance',
    ],
    '/programs/taekwondo': [
      'training/kick-756.webp',
      'Taekwondo athlete practising a side kick',
    ],
    '/programs/boxing': [
      'training/guard-756.webp',
      'Boxer practising her guard with a coach',
    ],
    '/achievements': [
      'hero/slider9.webp',
      'Medallists at the national Kalarippayattu championship',
    ],
    '/competitions': [
      'hero/slider10.webp',
      'Two competitors and a referee on the mat',
    ],
    '/press': ['hero/slider8.webp', 'A martial artist speaking to reporters'],
  };
  const [src, alt] = images[page.path] || [
    'hero/slider1.webp',
    'Students and coaches with medals at ' + BRAND,
  ];
  return [ORIGIN + '/assets/' + src, alt];
}

// Search results cut titles off after about 60 characters.
export const TITLE_LIMIT = 60;
export function pageTitle(page: Pick<Page, 'path' | 'heading'>) {
  if (page.path === '/') return BRAND + ' | Martial Arts in Lucknow';
  const heading = page.heading;
  if (heading.includes(BRAND) && heading.length <= TITLE_LIMIT) return heading;
  const short = heading.split(BRAND).join('GSAI');
  for (const title of [
    heading.includes(BRAND) ? short : heading + ' | ' + BRAND,
    short.includes('GSAI') ? short : short + ' | GSAI',
    short,
  ])
    if (title.length <= TITLE_LIMIT) return title;
  return (
    short
      .slice(0, TITLE_LIMIT - 1)
      .replace(/\s+\S*$/, '')
      .replace(/[ ,.:;|–—-]+$/, '') + '…'
  );
}

export function metadata(page: Page, email: string) {
  const title = pageTitle(page);
  const canonical = ORIGIN + page.path;
  const [image, alt] = socialImage(page);
  const organization = { '@id': ORIGIN + '/#academy' };
  const location = { '@id': ORIGIN + '/locations/lucknow#centre' };
  const website = { '@id': ORIGIN + '/#website' };
  const webpage = { '@id': canonical + '#page' };
  const crumbs = { '@id': canonical + '#breadcrumbs' };
  const article = page.detail === 'news' || page.detail === 'blog';
  const published = date(page.published);
  const graph: Record<string, unknown>[] = [
    {
      ...organization,
      '@type': ['Organization', 'SportsOrganization'],
      name: BRAND,
      url: ORIGIN + '/',
      logo: ORIGIN + '/assets/images/logo.webp',
      telephone: PHONE,
      email,
      location,
      sameAs: [
        'https://www.instagram.com/ghataksportsacademy',
        'https://www.youtube.com/@ghatakgsai',
      ],
    },
    {
      ...location,
      '@type': 'SportsActivityLocation',
      name: BRAND,
      url: ORIGIN + '/locations/lucknow',
      image: ORIGIN + '/assets/hero/slider3.webp',
      telephone: PHONE,
      email,
      parentOrganization: organization,
      address: {
        '@type': 'PostalAddress',
        streetAddress: STREET,
        addressLocality: 'Lucknow',
        addressRegion: 'Uttar Pradesh',
        postalCode: '226028',
        addressCountry: 'IN',
      },
    },
    {
      ...website,
      '@type': 'WebSite',
      name: BRAND,
      url: ORIGIN + '/',
      publisher: organization,
      inLanguage: 'en-IN',
    },
    {
      ...webpage,
      '@type': 'WebPage',
      name: title,
      description: page.description,
      url: canonical,
      inLanguage: 'en-IN',
      isPartOf: website,
      about: page.path === '/locations/lucknow' ? location : organization,
      breadcrumb: page.path === '/' ? undefined : crumbs,
    },
  ];
  if (page.path !== '/') {
    const parts = page.path.split('/');
    const parent = parts.length > 2 && parents[parts[1]];
    const trail = [
      ['Home', '/'],
      ...(parent ? [parent] : []),
      [page.course?.title || page.heading, page.path],
    ];
    graph.push({
      ...crumbs,
      '@type': 'BreadcrumbList',
      itemListElement: trail.map(([name, path], i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name,
        item: ORIGIN + path,
      })),
    });
  }
  if (article)
    graph.push({
      '@type': page.detail === 'news' ? 'NewsArticle' : 'Article',
      headline: page.heading,
      url: canonical,
      mainEntityOfPage: webpage,
      description: page.description,
      datePublished: published,
      author: organization,
      publisher: organization,
      image: page.image ? image : undefined,
      inLanguage: 'en-IN',
    });
  if (page.course)
    graph.push({
      '@type': 'Course',
      name: page.course.title,
      description: page.course.fullDescription,
      provider: organization,
      url: canonical,
      mainEntityOfPage: webpage,
    });
  // Do not manufacture a venue, ticket offer, organiser or attendance mode.
  const start = date(page.start),
    end = date(page.end);
  const onCampus =
    !!page.location &&
    page.location.includes(BRAND) &&
    /indira nagar/i.test(page.location) &&
    /lucknow/i.test(page.location);
  if (
    page.detail === 'event' &&
    start &&
    page.location &&
    !/\b(?:online|virtual|tba|tbd|zoom|to be announced|https?)\b/i.test(
      page.location
    ) &&
    (onCampus || page.location.includes(',')) &&
    (!end || Date.parse(end) >= Date.parse(start))
  ) {
    graph.push({
      '@type': 'Event',
      name: page.heading,
      url: canonical,
      description: page.description,
      mainEntityOfPage: webpage,
      image: page.image ? image : undefined,
      startDate: start,
      endDate: end,
      location: onCampus
        ? { '@type': 'Place', name: BRAND, address: ADDRESS }
        : {
            '@type': 'Place',
            name: page.location.split(',')[0].trim(),
            address: page.location,
          },
    });
  }
  return {
    title,
    canonical,
    json: JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': graph,
    }).replace(/</g, '\\u003c'),
    names: {
      description: page.description,
      robots: 'index, follow, max-image-preview:large',
      'twitter:card': 'summary_large_image',
      'twitter:title': title,
      'twitter:description': page.description,
      'twitter:image': image,
      'twitter:image:alt': alt,
    },
    properties: {
      'og:site_name': BRAND,
      'og:locale': 'en_IN',
      'og:type': article ? 'article' : 'website',
      'og:title': title,
      'og:description': page.description,
      'og:url': canonical,
      'og:image': image,
      'og:image:alt': alt,
      ...(article && published ? { 'article:published_time': published } : {}),
    },
  };
}

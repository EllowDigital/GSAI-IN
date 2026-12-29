// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { BRAND, ORIGIN } from '../src/seo/identity';

const read = (file) => readFileSync(file, 'utf8');
const raw = read('public/.well-known/ard.json');
const catalog = JSON.parse(raw);
const parser = new DOMParser();

it('advertises both discovery paths separately from the installable app', () => {
  const page = parser.parseFromString(read('index.html'), 'text/html');
  for (const rel of ['ard', 'ai-catalog']) {
    const links = page.head.querySelectorAll('link[rel="' + rel + '"]');
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute('href')).toBe('/.well-known/' + rel + '.json');
  }
  expect(
    page.head.querySelector('link[rel="manifest"]').getAttribute('href')
  ).toBe('/manifest.webmanifest');
});

it('publishes discoverable ARD entries with one artifact per identifier', () => {
  expect(catalog.specVersion).toBe('1.0');
  expect(catalog.host.displayName).toBe(BRAND);
  const ids = new Set();
  for (const entry of catalog.entries) {
    expect(
      entry.identifier.startsWith('urn:air:' + new URL(ORIGIN).hostname + ':')
    ).toBe(true);
    expect(ids.has(entry.identifier)).toBe(false);
    ids.add(entry.identifier);
    expect(entry.displayName).toContain(BRAND);
    expect(entry.representativeQueries.length).toBeGreaterThanOrEqual(2);
    expect(entry.representativeQueries.length).toBeLessThanOrEqual(5);
    expect('url' in entry).not.toBe('data' in entry);
  }
  expect(ids.size).toBeGreaterThan(0);
});

it('limits discovery to the public sitemap, guide, logo and indexed pages', () => {
  const xml = parser.parseFromString(
    read('public/sitemap.xml'),
    'application/xml'
  );
  const pages = new Set(
    Array.from(xml.querySelectorAll('url > loc'), (node) => node.textContent)
  );
  expect(catalog.host.documentationUrl).toBe(ORIGIN + '/llms.txt');
  expect(catalog.host.logoUrl).toBe(ORIGIN + '/assets/images/logo.webp');
  expect(catalog.entries.find((e) => e.type === 'application/xml')?.url).toBe(
    ORIGIN + '/sitemap.xml'
  );
  const guide = catalog.entries.find(
    (e) => e.type === 'application/ld+json'
  )?.data;
  expect(guide['@type']).toBe('ItemList');
  for (const item of guide.itemListElement) {
    expect(pages.has(item.url), item.url).toBe(true);
  }
  const allowed = new Set([
    ...pages,
    ORIGIN + '/llms.txt',
    ORIGIN + '/assets/images/logo.webp',
    ORIGIN + '/sitemap.xml',
    'https://schema.org',
  ]);
  JSON.parse(raw, (_, v) => {
    if (typeof v === 'string' && /^https?:/i.test(v))
      expect(allowed.has(v), v).toBe(true);
    return v;
  });
});

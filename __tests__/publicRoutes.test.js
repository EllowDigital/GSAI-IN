// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { matchPath } from 'react-router-dom';
import { programs } from '../src/constants/programsData';

const routes = [
  ...readFileSync('src/App.tsx', 'utf8').matchAll(/path="([^"]+)"/g),
]
  .map(([, path]) => path)
  .filter((path) => !path.includes('*'));
const paths = [
  ...readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>(.*?)<\/loc>/g),
].map(([, url]) => new URL(url).pathname);

it('indexes public destinations without portal pages, aliases or duplicates', () => {
  expect(new Set(paths).size).toBe(paths.length);
  for (const path of paths) {
    expect(path).not.toMatch(
      /^\/(admin|cms|student)(\/|$)|^\/event\/?$|^\/pages\//
    );
    expect(
      routes.some((route) => matchPath(route, path)),
      path
    ).toBe(true);
  }
  for (const path of routes.filter(
    (path) =>
      !path.includes(':') &&
      !path.startsWith('/pages/') &&
      !/^\/event\/?$/.test(path)
  ))
    expect(paths).toContain(path);
});

it('includes a detail route for each catalogue programme', () => {
  expect(paths.filter((p) => p.startsWith('/programs/')).sort()).toEqual(
    programs.map((p) => '/programs/' + p.slug).sort()
  );
});

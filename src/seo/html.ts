import { BRAND, ADDRESS, PHONE } from './identity.ts';
import { brandText } from './identity.ts';
import { pagePaths, staticPage, type Page } from './pages.ts';
import { metadata } from './metadata.ts';

export const titleMarker = '<title>' + BRAND + '</title>';

export function escapeHtml(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Editor-entered rich text becomes plain paragraphs that work without scripts.
export function textBlocks(source?: string | null) {
  return (source || '')
    .replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<\/(?:p|div|li|h[1-6]|blockquote|tr)\s*>|<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .split(/\n+/)
    .map((line) => brandText(line.replace(/\s+/g, ' ').trim()))
    .filter(Boolean)
    .map((line) => '<p>' + escapeHtml(line) + '</p>')
    .join('');
}

// Every public page links to every other one, so none depends on scripts to be found.
function siteLinks(current: string) {
  return pagePaths
    .filter((path) => path !== current)
    .map(
      (path) =>
        '<li><a href="' +
        path +
        '">' +
        escapeHtml(staticPage(path).heading) +
        '</a></li>'
    )
    .join('');
}

export function excludedHtml(html: string, label: string) {
  return html
    .replace(
      titleMarker,
      '<title>' +
        label +
        ' | ' +
        BRAND +
        '</title><meta data-rh="true" name="robots" content="noindex, follow">'
    )
    .replace(
      '<div id="root"></div>',
      '<div id="root"><noscript><main><h1>' +
        label +
        '</h1><a href="/">Return to ' +
        BRAND +
        '</a></main></noscript></div>'
    );
}

// Crawlers that run no scripts also skip <noscript>, so the page's own text ships as ordinary
// markup inside the app container. The app replaces it as soon as it starts.
// The same values and Helmet ownership markers are used on first load and SPA navigation.
export function pageHtml(html: string, page: Page, email: string, extra = '') {
  const { title, canonical, names, properties, json } = metadata(page, email);
  const meta = (attr: string, values: Record<string, string>) =>
    Object.entries(values)
      .map(
        ([name, value]) =>
          '<meta data-rh="true" ' +
          attr +
          '="' +
          name +
          '" content="' +
          escapeHtml(value) +
          '">'
      )
      .join('\n');
  const head = [
    '<title>' + escapeHtml(title) + '</title>',
    '<link data-rh="true" rel="canonical" href="' +
      escapeHtml(canonical) +
      '">',
    meta('name', names),
    meta('property', properties),
    '<script data-rh="true" type="application/ld+json">' + json + '</script>',
  ].join('\n');
  const fallback =
    '<main class="min-h-dvh bg-ink px-6 py-12 font-body text-bone sm:px-12 [&_a]:underline [&_h1]:mt-6 [&_h1]:font-display [&_h1]:text-5xl [&_h1]:uppercase [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:text-ember [&_li]:mt-2 [&_p]:mt-4 [&_address]:mt-8">' +
    '<a href="/">' +
    BRAND +
    '</a><h1>' +
    escapeHtml(page.heading) +
    '</h1><p>' +
    escapeHtml(page.description) +
    '</p>' +
    extra +
    '<nav aria-label="Site pages"><h2>Explore the academy</h2><ul>' +
    siteLinks(page.path) +
    '</ul></nav>' +
    '<address>' +
    ADDRESS +
    ' · <a href="tel:+916394135988">' +
    PHONE +
    '</a></address></main>';
  // Use callbacks so dollar sequences in editor-entered text stay literal.
  return html
    .replace(titleMarker, () => head)
    .replace(
      '<div id="root"></div>',
      () => '<div id="root">' + fallback + '</div>'
    );
}

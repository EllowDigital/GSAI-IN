import { BRAND, ADDRESS, PHONE } from './identity.ts';
import type { Page } from './pages.ts';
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
    '<noscript><main class="public-page-container py-12 text-bone">' +
    '<a href="/">' +
    BRAND +
    '</a><h1>' +
    escapeHtml(page.heading) +
    '</h1><p>' +
    escapeHtml(page.description) +
    '</p>' +
    extra +
    '<nav><a href="/programs">Compare programs</a> · <a href="/enroll">Admissions</a> · <a href="/faq">Training FAQs</a> · <a href="/contact">Contact us</a></nav>' +
    '<address>' +
    ADDRESS +
    ' · <a href="tel:+916394135988">' +
    PHONE +
    '</a></address></main></noscript>';
  // Use callbacks so dollar sequences in editor-entered text stay literal.
  return html
    .replace(titleMarker, () => head)
    .replace('<div id="root"></div>', () => fallback + '<div id="root"></div>');
}

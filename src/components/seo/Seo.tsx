import { Helmet } from 'react-helmet-async';
import { ACADEMY_CONTACT_EMAIL } from '@/config/contact';
import { BRAND } from '@/seo/identity';
import { metadata } from '@/seo/metadata';
import { staticPage, type Page, type PagePath } from '@/seo/pages';
import { memo } from 'react';

type Props = { page: PagePath | Page } | { noIndex: true; title: string };

export const Seo = memo(function Seo(props: Props) {
  if ('noIndex' in props)
    return (
      <Helmet>
        <title>{props.title + ' | ' + BRAND}</title>
        <meta name="robots" content="noindex, follow" />
      </Helmet>
    );
  const page =
    typeof props.page === 'string' ? staticPage(props.page) : props.page;
  const { title, canonical, names, properties, json } = metadata(
    page,
    ACADEMY_CONTACT_EMAIL
  );
  return (
    <Helmet>
      <title>{title}</title>
      <link rel="canonical" href={canonical} />
      {Object.entries(names).map(([name, content]) => (
        <meta key={name} name={name} content={content} />
      ))}
      {Object.entries(properties).map(([property, content]) => (
        <meta key={property} property={property} content={content} />
      ))}
      <script type="application/ld+json">{json}</script>
    </Helmet>
  );
});
export default Seo;

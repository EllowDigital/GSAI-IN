import '@/styles/academy-home.css';
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import Seo from '@/components/seo/Seo';

import HeroSection from '@/components/home/HeroSection';
import { ACADEMY_CONTACT_EMAIL } from '@/config/contact';
import { programs } from '@/constants/programsData';
import ProgramsSection from '@/components/home/ProgramsSection';
import AcademyStory from '@/components/home/AcademyStory';
const AcademyUpdates = lazy(() => import('@/components/home/AcademyUpdates'));
const ContactSection = lazy(() => import('@/components/home/ContactSection'));

function SectionSkeleton({ height }: { height: number }) {
  return (
    <div
      className="bg-ink px-6 py-12"
      style={{ minHeight: height }}
      aria-hidden="true"
    >
      <div className="mx-auto max-w-7xl space-y-5 motion-safe:animate-pulse">
        <div className="h-3 w-28 rounded-sm bg-ink-elevated" />
        <div className="h-12 w-2/3 rounded-sm bg-ink-elevated" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 rounded-md bg-ink-elevated" />
          ))}
        </div>
      </div>
    </div>
  );
}

// A single observer covers all deferred sections. Drop each target as it loads.
const pendingSections = new Map<Element, () => void>();
let observer: IntersectionObserver | undefined;
function watchSection(target: Element, show: () => void) {
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) pendingSections.get(entry.target)?.();
      }
    },
    { rootMargin: '650px 0px' }
  );
  pendingSections.set(target, show);
  observer.observe(target);
  return () => {
    observer?.unobserve(target);
    pendingSections.delete(target);
    if (!pendingSections.size) {
      observer?.disconnect();
      observer = undefined;
    }
  };
}
function DeferredSection({
  id,
  children,
  minHeight = 220,
}: {
  id?: string;
  children: ReactNode;
  minHeight?: number;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [shouldRender, setShouldRender] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );

  useEffect(() => {
    if (shouldRender) return;

    const target = hostRef.current;
    if (!target || typeof IntersectionObserver === 'undefined') return;

    return watchSection(target, () => setShouldRender(true));
  }, [shouldRender]);

  return (
    <div
      ref={hostRef}
      data-section={id}
      style={{
        minHeight: shouldRender ? undefined : minHeight,
        scrollMarginTop: 'calc(var(--nav-height) + 1.5rem)',
      }}
      className="w-full"
      data-deferred-section="true"
    >
      {shouldRender && (
        <Suspense fallback={<SectionSkeleton height={minHeight} />}>
          {children}
        </Suspense>
      )}
    </div>
  );
}

// Structured data for SEO rich snippets
const orgStructuredData = {
  '@context': 'https://schema.org',
  '@type': 'SportsOrganization',
  name: 'Ghatak Sports Academy India',
  alternateName: 'GSAI',
  url: 'https://ghataksportsacademy.com/',
  logo: {
    '@type': 'ImageObject',
    url: 'https://ghataksportsacademy.com/assets/images/logo.webp',
    width: 512,
    height: 512,
  },
  image: {
    '@type': 'ImageObject',
    url: 'https://ghataksportsacademy.com/assets/images/social-preview.png',
    width: 1200,
    height: 630,
  },
  description:
    'A multi-sport, martial arts, fitness and self-development academy in Lucknow, India. Structured programs for all ages.',
  contactPoint: [
    {
      '@type': 'ContactPoint',
      telephone: '+91 63941 35988',
      contactType: 'customer service',
      email: ACADEMY_CONTACT_EMAIL,
    },
  ],
  address: {
    '@type': 'PostalAddress',
    streetAddress:
      'Badshah kheda, Takrohi Rd, nearby Balaji Chauraha, Indira Nagar',
    addressLocality: 'Lucknow',
    addressRegion: 'Uttar Pradesh',
    postalCode: '226028',
    addressCountry: 'IN',
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: 26.9051619,
    longitude: 81.0177244,
  },
  sameAs: [
    'https://instagram.com/ghataksportsacademy',
    'https://facebook.com/ghataksportsacademy',
    'https://x.com/ghataksportsacademy',
    'https://www.linkedin.com/company/ghataksportsacademy',
  ],
};

const localBusinessStructuredData = {
  '@context': 'https://schema.org',
  '@type': 'SportsActivityLocation',
  name: 'Ghatak Sports Academy India',
  url: 'https://ghataksportsacademy.com/',
  image: {
    '@type': 'ImageObject',
    url: 'https://ghataksportsacademy.com/assets/images/logo.webp',
    width: 512,
    height: 512,
    caption: 'Ghatak Sports Academy India Logo',
  },
  telephone: '+91 63941 35988',
  email: ACADEMY_CONTACT_EMAIL,
  priceRange: '₹₹',
  currenciesAccepted: 'INR',
  paymentAccepted: 'Cash, UPI, Card',
  foundingDate: '2025-03',
  slogan: 'Building Champions Through Martial Arts Excellence',
  hasMap:
    'https://www.google.com/maps/place/Ghatak+Sports+Academy+India/@26.9051619,81.0177244,17z/data=!3m1!4b1!4m6!3m5!1s0x3999596def6ea9c7:0x23d2ceb539bff92!8m2!3d26.9051619!4d81.0177244!16s%2Fg%2F11x2gs6twk?entry=ttu&g_ep=EgoyMDI2MDIwMy4wIKXMDSoASAFQAw%3D%3D8Fc6E6tovpfXWZw',
  aggregateRating: {
    '@type': 'AggregateRating',
    ratingValue: '5.0',
    reviewCount: '104',
  },
  address: {
    '@type': 'PostalAddress',
    streetAddress:
      'Badshah kheda, Takrohi Rd, nearby Balaji Chauraha, Indira Nagar',
    addressLocality: 'Lucknow',
    addressRegion: 'Uttar Pradesh',
    postalCode: '226028',
    addressCountry: 'IN',
  },
  geo: {
    '@type': 'GeoCoordinates',
    latitude: 26.9051619,
    longitude: 81.0177244,
  },
  areaServed: [
    {
      '@type': 'City',
      name: 'Lucknow',
      containedInPlace: {
        '@type': 'State',
        name: 'Uttar Pradesh',
      },
    },
    {
      '@type': 'City',
      name: 'Gorakhpur',
      containedInPlace: {
        '@type': 'State',
        name: 'Uttar Pradesh',
      },
    },
    {
      '@type': 'City',
      name: 'Delhi',
    },
    {
      '@type': 'City',
      name: 'Mumbai',
    },
    {
      '@type': 'City',
      name: 'Bangalore',
    },
    {
      '@type': 'City',
      name: 'Hyderabad',
    },
    {
      '@type': 'City',
      name: 'Chennai',
    },
    {
      '@type': 'City',
      name: 'Kolkata',
    },
    {
      '@type': 'City',
      name: 'Pune',
    },
    {
      '@type': 'City',
      name: 'Jaipur',
    },
    {
      '@type': 'City',
      name: 'Ahmedabad',
    },
    {
      '@type': 'City',
      name: 'Surat',
    },
    {
      '@type': 'City',
      name: 'Kanpur',
    },
    {
      '@type': 'City',
      name: 'Varanasi',
    },
    {
      '@type': 'State',
      name: 'Uttar Pradesh',
    },
    {
      '@type': 'Country',
      name: 'India',
    },
  ],
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
      ],
      opens: '16:00',
      closes: '20:00',
    },
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Sunday'],
      opens: '07:00',
      closes: '11:00',
    },
  ],
  knowsAbout: [
    'Karate',
    'Taekwondo',
    'MMA',
    'Boxing',
    'Kickboxing',
    'Grappling',
    'Kalaripayattu',
    'Self-Defense',
    'Fitness',
  ],
  sameAs: [
    'https://instagram.com/ghataksportsacademy',
    'https://facebook.com/ghataksportsacademy',
    'https://x.com/ghataksportsacademy',
    'https://www.linkedin.com/company/ghataksportsacademy',
  ],
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Training Programs',
    itemListElement: [
      {
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: 'Karate Classes' },
      },
      {
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: 'Taekwondo Classes' },
      },
      {
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: 'MMA Training' },
      },
      {
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: 'Boxing Training' },
      },
      {
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: 'Kickboxing Classes' },
      },
      {
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: 'Self-Defense Training' },
      },
      {
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: 'Fitness and Conditioning' },
      },
    ],
  },
};

const programStructuredData = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Ghatak Sports Academy India Programs',
  itemListElement: programs.map(({ slug, title }, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: title,
    url: 'https://ghataksportsacademy.com/programs/' + slug,
  })),
};

export default function Index() {
  return (
    <div className="bg-ink w-full flex flex-col font-body antialiased">
      {/* Advanced SEO with comprehensive optimization */}
      <Seo
        title="Ghatak Sports Academy — Karate, MMA & Boxing in Lucknow"
        description="India's premier martial arts academy in Lucknow. Karate, Taekwondo, MMA, Boxing, Kickboxing, BJJ & Self-Defense for kids, women & adults. Free trial class available."
        canonical="/"

        type="website"
        keywords={[
          'GSAI',
          'Ghatak',
          'Ghatak Sports Academy',
          'Ghatak Sports Academy India',
          'martial arts academy India',
          'martial arts training India',
          'best martial arts academy lucknow',
          'top karate classes lucknow indira nagar',
          'professional taekwondo training lucknow uttar pradesh',
          'best mma training center lucknow near me',
          'boxing classes for beginners lucknow',
          'kickboxing training lucknow women men kids',
          'self defense classes for girls women lucknow',
          'affordable martial arts training india',
          'best sports academy uttar pradesh',
          'ghatak sports academy india reviews',
          'martial arts school near me lucknow',
          'kids karate classes lucknow age 5-15',
          'adult martial arts training lucknow evening',
          'certified professional martial arts instructors lucknow',
          'martial arts fitness weight loss lucknow',
          'best combat sports training center india',
          'women self defense training near indira nagar',
          'karate taekwondo mma classes badshah kheda',
          'boxing gym lucknow takrohi road',
          'martial arts academy near gomti nagar',
          'sports training center indira nagar lucknow',
          'kickboxing classes lucknow morning evening',
          'taekwondo classes kids adults lucknow',
          'self defense training women lucknow uttar pradesh',
          'martial arts gorakhpur uttar pradesh',
          'karate training gorakhpur eastern up',
          'best martial arts uttar pradesh india',
          'sports academy lucknow ranking top',
          'professional martial arts india international',
          'beginner martial arts classes lucknow',
          'advanced mma training lucknow',
          'grappling jiu jitsu classes lucknow',
          'kalaripayattu indian martial arts lucknow',
          'fat loss fitness program lucknow gym',
          'combat sports fitness training india',
          'martial arts delhi mumbai bangalore',
          'karate classes delhi ncr up bihar',
          'mma training mumbai pune bangalore',
          'boxing kickboxing hyderabad chennai',
          'self defense training indian cities',
          'martial arts academy pan india',
          'sports training center north india',
          'combat sports eastern india',
          'martial arts western india gujarat',
          'karate taekwondo south india',
          'best martial arts school india worldwide',
          'international martial arts training india',
          'olympic martial arts training lucknow',
          'competitive martial arts india championships',
          'Lucknow',
          'Indira Nagar',
          'Takrohi',
          'Uttar Pradesh',
          'Gorakhpur',
          'India',
          'martial arts academy',
          'karate classes',
          'MMA training',
          'boxing classes',
          'fitness training',
          'self defense',
          'kickboxing classes',
          'grappling training',
          'kalaripayattu training',
          'fat loss program',
          'sports academy India',
          'corporate training',
          'MNC training',
          'corporate self defense',
          'team building',
          'workplace safety',
          'corporate wellness',
        ]}
        category="Sports & Fitness"
        structuredData={[
          orgStructuredData,

          localBusinessStructuredData,
          programStructuredData,
        ]}
      >
        {/* Additional performance meta tags */}
        <meta name="google-site-verification" content="7c06ba0fd23ccdce" />
      </Seo>

      {/* Main Content with improved semantic structure */}
      <div className="flex-1 flex flex-col gap-0">
        <HeroSection />
        <ProgramsSection />
        <AcademyStory />
        <DeferredSection id="updates" minHeight={920}>
          <AcademyUpdates />
        </DeferredSection>
        <DeferredSection id="contact" minHeight={800}>
          <ContactSection />
        </DeferredSection>
      </div>
    </div>
  );
}

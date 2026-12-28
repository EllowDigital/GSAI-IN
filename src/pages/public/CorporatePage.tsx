import PublicPageIntro from '@/components/public/PublicPageIntro';
import CorporateSection from '@/components/home/CorporateSection';
import { Seo } from '@/components/seo/Seo';

const corporateServiceStructuredData = {
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  name: 'Ghatak Sports Academy India - Corporate Training',
  serviceType: [
    'Corporate Self-Defense',
    'Team Building',
    'Executive Coaching',
  ],
  areaServed: 'Lucknow, Uttar Pradesh, India',
  provider: {
    '@type': 'Organization',
    name: 'Ghatak Sports Academy India',
    url: 'https://ghataksportsacademy.com',
  },
  description:
    'Tailored corporate training and workplace safety programs for businesses, MNCs and organisations in Lucknow and surrounding regions.',
};

export default function CorporatePage() {
  return (
    <>
      <Seo
        title="Corporate training in Lucknow | Ghatak Sports Academy India"
        description="Self-defence workshops, team building and executive coaching for workplaces in Lucknow and across Uttar Pradesh."
        canonical="/corporate"
        structuredData={[corporateServiceStructuredData]}
      />
      <PublicPageIntro
        scene="ritual"
        eyebrow="Corporate training"
        title="Train together."
        accent="Build a stronger team."
        description="We work with HR and L&D teams in Lucknow and across Uttar Pradesh on self-defence, team building, leadership under pressure and workplace wellness."
        ctaTo="/contact"
        ctaLabel="Request a proposal"
      />
      <CorporateSection standalone />
    </>
  );
}

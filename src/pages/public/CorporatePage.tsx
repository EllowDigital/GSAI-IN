import PublicPageIntro from '@/components/public/PublicPageIntro';
import CorporateSection from '@/components/home/CorporateSection';
import { Seo } from '@/components/seo/Seo';

export default function CorporatePage() {
  return (
    <>
      <Seo
        title="Corporate training in Lucknow | Ghatak Sports Academy India"
        description="Self-defence workshops, team building and executive coaching for workplaces in Lucknow and across Uttar Pradesh."
        canonical="/corporate"
      />
      <PublicPageIntro
        eyebrow="Corporate training"
        title="Train together."
        accent="Build a stronger team."
        description="Work with our instructors to plan a self-defence workshop, a team session or coaching for your organisation."
        ctaTo="/contact"
        ctaLabel="Request a proposal"
      />
      <CorporateSection />
    </>
  );
}

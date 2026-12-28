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

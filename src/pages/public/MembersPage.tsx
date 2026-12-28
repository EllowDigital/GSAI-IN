import { Link } from 'react-router-dom';
import Seo from '@/components/seo/Seo';
import PublicPageIntro from '@/components/public/PublicPageIntro';
import FounderSection from '@/components/home/FounderSection';

// Only confirmed academy members belong here; do not invent staff profiles.
const members = [
  {
    id: 'nitesh-yadav',
    name: 'Mr. Nitesh Yadav',
    role: 'Founder & Director',
    Profile: FounderSection,
  },
];

export default function MembersPage() {
  return (
    <>
      <Seo
        title="Academy Members | Ghatak Sports Academy India"
        description="Meet the people behind Ghatak Sports Academy India, including founder and director Mr. Nitesh Yadav."
        canonical="/members"
      />
      <PublicPageIntro
        eyebrow="Our members"
        ctaTo="/coaches"
        ctaLabel="Explore our coaching team"
        title="The people behind"
        accent="your progress."
        description="Meet the academy’s leadership and the people who champion discipline, confidence and lifelong growth."
      />
      <section aria-label="Academy members">
        {members.map(({ id, Profile }) => (
          <Profile key={id} standalone />
        ))}
      </section>
      <section className="public-page-container py-12 sm:py-16">
        <div className="gs-card flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="gs-eyebrow mb-3">On the training floor</p>
            <h2 className="gs-display text-3xl sm:text-4xl">
              Explore our coaching team.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-bone/60">
              Learn more about coaching across the academy’s disciplines.
            </p>
          </div>
          <Link to="/coaches" className="gs-btn-ghost shrink-0">
            Meet the coaches
          </Link>
        </div>
      </section>
    </>
  );
}

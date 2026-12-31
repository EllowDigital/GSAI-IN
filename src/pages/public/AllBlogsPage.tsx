import { Seo } from '@/components/seo/Seo';
import PublicPageIntro from '@/components/public/PublicPageIntro';
import { BlogsFeed } from '@/components/home/BlogNewsSection';

export default function AllBlogsPage() {
  return (
    <>
      <Seo page="/blogs" />
      <div className="academy-archive">
        <PublicPageIntro
          eyebrow="Academy journal"
          title="Blog &"
          accent="Insights"
          description="Explore stories, training tips and inspiration from our academy—community highlights, athlete journeys and martial arts wisdom."
        />
        <section
          className="public-page-container pb-20"
          aria-label="All articles"
        >
          <BlogsFeed />
        </section>
      </div>
    </>
  );
}

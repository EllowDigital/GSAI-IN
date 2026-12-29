import { Seo } from '@/components/seo/Seo';
import PublicPageIntro from '@/components/public/PublicPageIntro';
import { BlogsFeed } from '@/components/home/BlogNewsSection';

export default function AllBlogsPage() {
  return (
    <>
      <Seo
        title="Blog | Martial Arts Tips & Stories | GSAI"
        description="Martial arts insights, training tips, athlete journeys and academy highlights from Ghatak Sports Academy India."
        canonical="/blogs"
        keywords={[
          'martial arts blog',
          'karate training tips',
          'taekwondo articles',
          'sports academy blog',
          'martial arts insights',
        ]}
      />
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

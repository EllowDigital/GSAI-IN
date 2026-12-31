import { Seo } from '@/components/seo/Seo';
import PublicPageIntro from '@/components/public/PublicPageIntro';
import { NewsFeed } from '@/components/home/NewsSection';

export default function AllNewsPage() {
  return (
    <>
      <Seo page="/news" />
      <div className="academy-archive">
        <PublicPageIntro
          eyebrow="Academy news"
          title="News &"
          accent="Highlights"
          description="Stay updated with the latest announcements, achievements and inspiring moments from Ghatak Sports Academy India."
        />
        <section className="public-page-container pb-20" aria-label="All news">
          <NewsFeed />
        </section>
      </div>
    </>
  );
}

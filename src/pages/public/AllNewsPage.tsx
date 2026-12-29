import { Seo } from '@/components/seo/Seo';
import PublicPageIntro from '@/components/public/PublicPageIntro';
import { NewsFeed } from '@/components/home/NewsSection';

export default function AllNewsPage() {
  return (
    <>
      <Seo
        title="All News - Ghatak Sports Academy India"
        description="Read all the latest news, announcements, and achievements from Ghatak Sports Academy India. Stay updated with our martial arts community updates."
        canonical="/news"
        keywords={[
          'martial arts news',
          'sports academy news',
          'karate updates',
          'taekwondo news',
          'academy announcements',
        ]}
      />
      <div className="academy-archive">
        <PublicPageIntro
          eyebrow="Academy news"
          title="News &"
          accent="Highlights"
          description="Stay updated with the latest announcements, achievements and inspiring moments from Ghatak Sports Academy."
        />
        <section className="public-page-container pb-20" aria-label="All news">
          <NewsFeed />
        </section>
      </div>
    </>
  );
}

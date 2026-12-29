import { Seo } from '@/components/seo/Seo';
import PublicPageIntro from '@/components/public/PublicPageIntro';
import { EventsFeed } from '@/components/home/EventsSection';

export default function AllEventsPage() {
  return (
    <>
      <Seo
        title="All Events - Ghatak Sports Academy India"
        description="Browse all upcoming events, tournaments, and workshops at Ghatak Sports Academy India. Join our martial arts community for exciting competitions and training sessions."
        canonical="/events"
        keywords={[
          'martial arts events',
          'tournaments',
          'karate competitions',
          'taekwondo tournaments',
          'sports academy events',
        ]}
      />
      <div className="academy-archive">
        <PublicPageIntro
          scene="kick"
          eyebrow="Academy events"
          title="Events &"
          accent="Tournaments"
          description="Discover tournaments, workshops and special events. Join our martial arts community and be part of the action."
        />
        <section
          className="public-page-container pb-20"
          aria-label="All events"
        >
          <EventsFeed />
        </section>
      </div>
    </>
  );
}

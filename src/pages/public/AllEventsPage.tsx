import { Seo } from '@/components/seo/Seo';
import PublicPageIntro from '@/components/public/PublicPageIntro';
import { EventsFeed } from '@/components/home/EventsSection';

export default function AllEventsPage() {
  return (
    <>
      <Seo page="/events" />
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

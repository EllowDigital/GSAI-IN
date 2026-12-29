import { SectionHeader } from '@/components/home/SectionHeader';
import { UpdateCard, UpdateGrid } from '@/components/public/UpdateCards';
import { EventModal } from '@/components/modals/EventModal';
import { useEventsQuery, type EventRow } from '@/hooks/usePublicContent';
import { eventDates } from '@/utils/publicDate';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function EventsFeed({ preview = false }: { preview?: boolean }) {
  const query = useEventsQuery(preview ? 3 : undefined);
  const navigate = useNavigate();
  const [selected, setSelected] = useState<EventRow | null>(null);
  const handleCloseModal = () => setSelected(null);
  function handleViewFullPage(id: string) {
    handleCloseModal();
    navigate('/event/' + id);
  }
  return (
    <>
      <UpdateGrid
        query={query}
        label="events"
        empty="No events scheduled"
        archive={preview ? '/events' : undefined}
      >
        {(query.data ?? []).map((row) => (
          <UpdateCard
            key={row.id}
            title={row.title}
            image={row.image_url}
            preview={preview}
            href={'/event/' + row.id}
            date={eventDates(row.from_date, row.end_date, row.date).display}
            tag={row.tag}
            location={row.location || 'Ghatak Sports Academy'}
            description={row.description}
            onRead={() => setSelected(row)}
          />
        ))}
      </UpdateGrid>
      <EventModal
        event={selected}
        isOpen={!!selected}
        onClose={handleCloseModal}
        onViewFullPage={handleViewFullPage}
      />
    </>
  );
}

export default function EventsSection() {
  return (
    <section id="events" className="feed-content">
      <div className="section-stack">
        <SectionHeader
          compact
          eyebrow="Upcoming & Highlights"
          title="Events &"
          accent="Tournaments"
          description="Join us for exciting tournaments, workshops, and special events that bring our martial arts community together."
        />
        <EventsFeed preview />
      </div>
    </section>
  );
}

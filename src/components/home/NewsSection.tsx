import { SectionHeader } from '@/components/home/SectionHeader';
import { UpdateCard, UpdateGrid } from '@/components/public/UpdateCards';
import { NewsModal } from '@/components/modals/NewsModal';
import { useNewsQuery, type NewsRow } from '@/hooks/usePublicContent';
import { publicDate } from '@/utils/publicDate';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function NewsFeed({ preview = false }: { preview?: boolean }) {
  const query = useNewsQuery(preview ? 3 : undefined);
  const navigate = useNavigate();
  const [selected, setSelected] = useState<NewsRow | null>(null);
  const handleCloseModal = () => setSelected(null);
  function handleViewFullPage(id: string) {
    handleCloseModal();
    navigate('/news/' + id);
  }
  return (
    <>
      <UpdateGrid
        query={query}
        label="news"
        empty="No news yet"
        archive={preview ? '/news' : undefined}
      >
        {(query.data ?? []).map((row) => (
          <UpdateCard
            key={row.id}
            title={row.title}
            image={row.image_url}
            preview={preview}
            href={'/news/' + row.id}
            date={publicDate(row.date)}
            description={row.short_description}
            onRead={() => setSelected(row)}
          />
        ))}
      </UpdateGrid>
      <NewsModal
        news={selected}
        isOpen={!!selected}
        onClose={handleCloseModal}
        onViewFullPage={handleViewFullPage}
      />
    </>
  );
}

export default function NewsSection() {
  return (
    <section id="news" className="feed-content">
      <div className="section-stack">
        <SectionHeader
          compact
          eyebrow="Latest Updates"
          title="News &"
          accent="Highlights"
          description="Stay updated with the latest announcements, achievements, and inspiring moments from Ghatak Sports Academy India."
        />
        <NewsFeed preview />
      </div>
    </section>
  );
}

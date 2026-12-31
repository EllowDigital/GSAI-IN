import { SectionHeader } from '@/components/home/SectionHeader';
import { UpdateCard, UpdateGrid } from '@/components/public/UpdateCards';
import { BlogPostModal } from '@/components/modals/BlogPostModal';
import { useBlogsQuery } from '@/hooks/usePublicContent';
import { publicDate } from '@/utils/publicDate';
import { useBlogPreview } from '@/hooks/useBlogPreview';

export function BlogsFeed({ preview = false }: { preview?: boolean }) {
  const query = useBlogsQuery(preview ? 3 : undefined);
  const {
    selectedBlog,
    isModalOpen,
    pendingId,
    handleCloseModal,
    handleReadMore,
    handleViewFullPage,
  } = useBlogPreview();
  return (
    <>
      <UpdateGrid
        query={query}
        label="articles"
        empty="No articles yet"
        archive={preview ? '/blogs' : undefined}
      >
        {(query.data ?? []).map((row, index) => (
          <UpdateCard
            key={row.id}
            title={row.title}
            image={row.image_url}
            preview={preview}
            href={'/blog/' + row.id}
            date={publicDate(row.published_at)}
            tag={index === 0 ? 'Featured' : null}
            minutes={
              row.description
                ? Math.max(
                    1,
                    Math.ceil(row.description.trim().split(/\s+/).length / 200)
                  )
                : 2
            }
            description={
              row.description ||
              'Discover insights and stories from our martial arts community.'
            }
            busy={pendingId === row.id}
            onRead={() => void handleReadMore(row.id)}
          />
        ))}
      </UpdateGrid>
      <BlogPostModal
        post={selectedBlog}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onViewFullPage={handleViewFullPage}
      />
    </>
  );
}

export default function BlogNewsSection() {
  return (
    <section id="blog" className="feed-content">
      <div className="section-stack">
        <SectionHeader
          compact
          eyebrow="Latest Insights"
          title="Blog &"
          accent="Insights"
          description="Explore stories, expert tips, and inspiration from Ghatak Sports Academy India—community highlights, athlete journeys, and martial arts wisdom."
        />
        <BlogsFeed preview />
      </div>
    </section>
  );
}

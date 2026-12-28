import PublicPageIntro from '@/components/public/PublicPageIntro';
import React from 'react';

import {
  BookOpenText,
  Calendar,
  ArrowRight,

  Clock,
  User,
} from 'lucide-react';

import { Seo } from '@/components/seo/Seo';
import { BlogPostModal } from '@/components/modals/BlogPostModal';
import { useBlogPreview } from '@/hooks/useBlogPreview';
import { useBlogsQuery } from '@/hooks/usePublicContent';

function formatDate(dt: string) {
  return new Date(dt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function getReadingTime(description: string | null): string {
  if (!description) return '2 min read';
  const wordsPerMinute = 200;
  const wordCount = description.split(' ').length;
  const readingTime = Math.ceil(wordCount / wordsPerMinute);
  return `${readingTime} min read`;
}

const AllBlogsPage: React.FC = () => {
  
  const {
    selectedBlog,
    isModalOpen,
    pendingId,
    handleCloseModal,
    handleReadMore,
    handleViewFullPage,
  } = useBlogPreview();

  const {
    data: posts = [],
    isLoading: loading,
    error,
    refetch,
    isFetching,
  } = useBlogsQuery();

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

      <div className="academy-archive"><PublicPageIntro
              eyebrow="Academy journal"
              title="Blog &"
              accent="Insights"
              description="Explore stories, training tips and inspiration from our academy—community highlights, athlete journeys and martial arts wisdom."
            />

        {/* Blog Content */}
        <section className="public-page-container pb-20">
          <div className="max-w-7xl mx-auto">
            <div
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
              
              
              
            >
              {error && !posts.length ? (
                <div
                  className="col-span-full mx-auto py-12 text-center"
                  role="alert"
                >
                  <p className="mb-4">We couldn’t load the articles.</p>
                  <button
                    type="button"
                    disabled={isFetching}
                    onClick={() => void refetch()}
                    className="gs-btn"
                  >
                    {isFetching ? 'Retrying…' : 'Try again'}
                  </button>
                </div>
              ) : loading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="group bg-ink rounded-2xl overflow-hidden border border-bone/10"
                    
                    
                    
                  >
                    <div className="aspect-video bg-bone/5 animate-pulse" />
                    <div className="p-6 space-y-4">
                      <div className="flex items-center gap-2">
                        <div className="h-4 bg-bone/5 rounded w-24 animate-pulse" />
                        <div className="h-4 bg-bone/5 rounded w-20 animate-pulse" />
                      </div>
                      <div className="h-6 bg-bone/5 rounded w-full animate-pulse" />
                      <div className="h-4 bg-bone/5 rounded w-3/4 animate-pulse" />
                      <div className="h-4 bg-bone/5 rounded w-1/2 animate-pulse" />
                    </div>
                  </div>
                ))
              ) : posts.length > 0 ? (
                posts.map((post, index) => (
                  <article
                    key={post.id}
                    className="group bg-ink rounded-2xl   transition-all duration-500 overflow-hidden border border-bone/10 hover:border-ember/30"
                    
                    
                    
                    
                  >
                    <div className="relative aspect-video overflow-hidden">
                      {post.image_url ? (
                        <img
                          src={post.image_url}
                          alt={post.title}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.035]"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-ink-elevated to-ink-deep flex items-center justify-center border-b border-bone/5">
                          <BookOpenText className="w-16 h-16 text-bone/10 group-hover:text-ember/20 transition-colors" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-ink-deep/80 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity duration-300" />
                      {index === 0 && (
                        <div className="absolute top-4 left-4 bg-ember text-ember-foreground px-3 py-1 rounded-full text-xs font-bold  uppercase tracking-wider">
                          Featured
                        </div>
                      )}
                    </div>

                    <div className="p-6">
                      <div className="flex flex-wrap items-center gap-2 mb-4 text-xs font-medium text-bone/65">
                        <div className="flex items-center gap-1.5 bg-bone/5 px-2.5 py-1 rounded-full border border-bone/5">
                          <Calendar className="w-3.5 h-3.5 text-ember" />
                          <span>
                            {post.published_at
                              ? formatDate(post.published_at)
                              : 'Draft'}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 bg-bone/5 px-2.5 py-1 rounded-full border border-bone/5">
                          <Clock className="w-3.5 h-3.5 text-ember" />
                          <span>{getReadingTime(post.description)}</span>
                        </div>
                      </div>

                      <h2 className="text-xl font-bold text-bone mb-3 line-clamp-2 group-hover:text-ember transition-colors duration-300">
                        {post.title}
                      </h2>

                      <p className="text-bone/60 text-sm leading-relaxed line-clamp-3 mb-6">
                        {post.description ||
                          'Discover insights and stories from our martial arts community...'}
                      </p>

                      <div className="flex items-center justify-between pt-4 border-t border-bone/5">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-ember text-ember-foreground flex items-center justify-center text-[10px] font-bold text-bone">
                            GS
                          </div>
                          <span className="text-xs font-medium text-bone/60">
                            GSAI Team
                          </span>
                        </div>

                        <button
                          type="button"
                          disabled={pendingId === post.id}
                          aria-busy={pendingId === post.id}
                          aria-label={"Read more about "+post.title} onClick={() => handleReadMore(post.id)}
                          className="gs-link"
                        >
                          {pendingId === post.id ? 'Opening…' : 'Read More'}
                          <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))
              ) : (
                <div
                  className="col-span-full max-w-2xl mx-auto text-center py-20"
                  
                  
                  
                >
                  <div className="w-24 h-24 bg-bone/5 rounded-full flex items-center justify-center mx-auto mb-6 border border-bone/10">
                    <BookOpenText className="w-10 h-10 text-bone/65" />
                  </div>

                  <h2 className="text-2xl font-bold text-bone mb-4">
                    No Blogs Yet
                  </h2>

                  <p className="text-bone/60 text-lg leading-relaxed mb-8">
                    We're working on creating amazing content for you. Stay
                    tuned for our latest insights, training tips, and inspiring
                    stories from the world of martial arts!
                  </p>

                  <div className="inline-flex items-center gap-2 px-6 py-3 bg-bone/5 rounded-full border border-bone/10">
                    <Clock className="w-5 h-5 text-ember" />
                    <span className="text-bone/75 font-medium">
                      Coming Soon
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      <BlogPostModal
        post={selectedBlog}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onViewFullPage={handleViewFullPage}
      />
    </>
  );
};

export default AllBlogsPage;

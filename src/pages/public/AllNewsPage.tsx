import PublicPageIntro from '@/components/public/PublicPageIntro';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  ArrowRight,

  Clock,
  Newspaper,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';

import { Seo } from '@/components/seo/Seo';
import { NewsModal } from '@/components/modals/NewsModal';
import { useNewsQuery } from '@/hooks/usePublicContent';
import { formatErrorForDisplay } from '@/utils/errorHandling';

type NewsItem = {
  id: string;
  title: string;
  short_description: string | null;
  date: string;
  image_url: string | null;
  status: string | null;
  created_by: string | null;
};

const AllNewsPage: React.FC = () => {
  const navigate = useNavigate();
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const {
    data: news = [],
    isLoading: loading,
    error,
    refetch: refresh,
  } = useNewsQuery();

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

  const handleReadMore = (newsItem: NewsItem) => {
    setSelectedNews(newsItem);
    setIsModalOpen(true);
  };

  const handleViewFullPage = (id: string) => {
    setIsModalOpen(false);
    navigate(`/news/${id}`);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedNews(null);
  };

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

      <div className="academy-archive"><PublicPageIntro
              eyebrow="Academy news"
              title="News &"
              accent="Highlights"
              description="Stay updated with the latest announcements, achievements and inspiring moments from Ghatak Sports Academy."
            />

        {/* News Content */}
        <section className="public-page-container pb-20">
          <div className="max-w-7xl mx-auto">
            {/* Error State */}
            {error && (
              <div
                
                
                className="mb-8 p-4 bg-ember/10 border border-ember/20 rounded-xl"
              >
                <div className="flex items-center gap-3 text-ember">
                  <AlertCircle className="w-5 h-5 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="font-medium">Failed to load news</p>
                    <p className="text-sm text-ember mt-1">
                      {formatErrorForDisplay(error)}
                    </p>
                  </div>
                  <button
                    onClick={() => refresh()}
                    className="min-h-11 min-w-11 p-3 text-ember hover:bg-ember/10 rounded-lg transition-colors"
                    title="Retry loading news"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* News Grid */}
            <div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8"
              
              
              
            >
              {loading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="bg-ink rounded-2xl border border-bone/10 overflow-hidden animate-pulse"
                    
                    
                    
                  >
                    <div className="aspect-video bg-bone/5" />
                    <div className="p-6 space-y-4">
                      <div className="h-4 w-20 bg-bone/5 rounded" />
                      <div className="h-6 w-full bg-bone/5 rounded" />
                      <div className="h-4 w-3/4 bg-bone/5 rounded" />
                      <div className="h-4 w-1/2 bg-bone/5 rounded" />
                    </div>
                  </div>
                ))
              ) : error && !news.length ? null : news.length > 0 ? (
                news.map((item) => (
                  <div
                    key={item.id}
                    className="group bg-ink rounded-2xl border border-bone/10 overflow-hidden hover:border-ember/50 transition-all duration-300 "
                    
                    
                    
                  >
                    {/* Image */}
                    <div className="relative aspect-video overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-t from-ink-deep/80 via-transparent to-transparent z-10" />
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.title}
                          className="w-full h-full object-cover transition-all duration-700 group-hover:scale-[1.035]"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full bg-ink-elevated flex items-center justify-center flex-col">
                          <Newspaper className="w-12 h-12 text-bone/20 mb-2" />
                          <span className="text-bone/65 text-sm font-medium">
                            No Image
                          </span>
                        </div>
                      )}
                      <div className="absolute top-4 left-4 z-20 bg-ink-deep/60 backdrop-blur-md border border-bone/10 rounded-lg px-3 py-2  flex items-center gap-2 text-bone text-sm font-semibold">
                        <Calendar className="w-4 h-4 text-ember" />
                        {formatDate(item.date)}
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-6 relative z-20">
                      <div className="flex items-center gap-2 text-ember text-sm mb-3 font-medium">
                        <Clock className="w-4 h-4" />
                        <span>Recently published</span>
                      </div>

                      <h2 className="text-xl font-bold text-bone mb-3 line-clamp-2 group-hover:text-ember transition-colors duration-300">
                        {item.title}
                      </h2>

                      <p className="text-bone/60 text-sm leading-relaxed line-clamp-3 mb-6">
                        {item.short_description || 'No description available'}
                      </p>

                      <button
                        aria-label={"Read more about "+item.title} onClick={() => handleReadMore(item)}
                        className="gs-link"
                      >
                        <span>Read more</span>
                        <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div
                  className="col-span-full"
                  
                  
                  
                >
                  <div className="text-center py-16">
                    <div className="w-20 h-20 bg-bone/5 rounded-full flex items-center justify-center mx-auto mb-6 border border-bone/10">
                      <Newspaper className="w-10 h-10 text-ember" />
                    </div>
                    <h2 className="text-2xl font-bold text-bone mb-3">
                      No News Yet
                    </h2>
                    <p className="text-bone/60 max-w-md mx-auto">
                      We'll share exciting updates and achievements here soon.
                      Stay tuned!
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>

      <NewsModal
        news={selectedNews}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onViewFullPage={handleViewFullPage}
      />
    </>
  );
};

export default AllNewsPage;

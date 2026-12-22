import PublicPageIntro from '@/components/public/PublicPageIntro';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  ArrowRight,
  ArrowLeft,
  Clock,
  Newspaper,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { motion } from 'framer-motion';
import Navbar from '@/components/layout/Navbar';
import FooterSection from '@/components/layout/FooterSection';
import { Seo } from '@/components/seo/Seo';
import { NewsModal } from '@/components/modals/NewsModal';
import { useEnhancedQuery } from '@/hooks/useEnhancedQuery';
import { supabase } from '@/services/supabase/client';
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
    refresh,
  } = useEnhancedQuery({
    queryKey: ['news', 'all', 'published'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('news')
        .select(
          'id, title, short_description, date, image_url, status, created_by'
        )
        .eq('status', 'Published')
        .order('date', { ascending: false });

      if (error) throw error;
      return (data as NewsItem[]) || [];
    },
    enableRealtime: true,
    realtimeTable: 'news',
    staleTime: 1000 * 60 * 2,
    retryAttempts: 3,
  });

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

      <Navbar />

      <main className="min-h-dvh bg-ink-deep relative overflow-hidden font-body text-bone">
        {/* Decorative Background */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-ember/20 rounded-full blur-[100px]" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-ember/20 rounded-full blur-[100px]" />
        </div>

        {/* Header Section */}
        <section className="relative pt-28 pb-8 px-4 sm:px-6 lg:px-8">
          <div className="relative z-10 max-w-7xl mx-auto">
            {/* Back Button */}
            <motion.button
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 mb-8 px-4 py-2 text-bone/60 hover:text-ember transition-colors rounded-full hover:bg-bone/5"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Home
            </motion.button>

            {/* Page Header */}
            <PublicPageIntro
              embedded
              eyebrow="Academy news"
              title="News &"
              accent="Highlights"
              description="Stay updated with the latest announcements, achievements and inspiring moments from Ghatak Sports Academy."
            />
          </div>
        </section>

        {/* News Content */}
        <section className="px-4 sm:px-6 lg:px-8 pb-20 relative z-10">
          <div className="max-w-7xl mx-auto">
            {/* Error State */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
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
                    className="p-2 text-ember hover:bg-ember/10 rounded-lg transition-colors"
                    title="Retry loading news"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {/* News Grid */}
            <motion.div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, staggerChildren: 0.1 }}
            >
              {loading ? (
                Array.from({ length: 6 }).map((_, idx) => (
                  <motion.div
                    key={idx}
                    className="bg-ink rounded-2xl border border-bone/10 overflow-hidden animate-pulse"
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: idx * 0.05 }}
                  >
                    <div className="h-48 bg-bone/5" />
                    <div className="p-6 space-y-4">
                      <div className="h-4 w-20 bg-bone/5 rounded" />
                      <div className="h-6 w-full bg-bone/5 rounded" />
                      <div className="h-4 w-3/4 bg-bone/5 rounded" />
                      <div className="h-4 w-1/2 bg-bone/5 rounded" />
                    </div>
                  </motion.div>
                ))
              ) : news.length > 0 ? (
                news.map((item, idx) => (
                  <motion.div
                    key={item.id}
                    className="group bg-ink rounded-2xl border border-bone/10 overflow-hidden hover:border-ember/50 transition-all duration-300 hover:shadow-2xl hover:shadow-none"
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: idx * 0.05 }}
                  >
                    {/* Image */}
                    <div className="relative h-56 overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-t from-ink-deep/80 via-transparent to-transparent z-10" />
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.title}
                          className="w-full h-full object-cover transition-all duration-700 group-hover:scale-110"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full bg-ink-elevated flex items-center justify-center flex-col">
                          <Newspaper className="w-12 h-12 text-bone/20 mb-2" />
                          <span className="text-bone/40 text-sm font-medium">
                            No Image
                          </span>
                        </div>
                      )}
                      <div className="absolute top-4 left-4 z-20 bg-ink-deep/60 backdrop-blur-md border border-bone/10 rounded-lg px-3 py-2 shadow-lg flex items-center gap-2 text-bone text-sm font-semibold">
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

                      <h3 className="text-xl font-bold text-bone mb-3 line-clamp-2 group-hover:text-ember transition-colors duration-300">
                        {item.title}
                      </h3>

                      <p className="text-bone/60 text-sm leading-relaxed line-clamp-3 mb-6">
                        {item.short_description || 'No description available'}
                      </p>

                      <button
                        onClick={() => handleReadMore(item)}
                        className="flex items-center gap-2 text-bone font-medium text-sm group-hover:text-ember transition-all duration-300"
                      >
                        <span>Read more</span>
                        <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  </motion.div>
                ))
              ) : (
                <motion.div
                  className="col-span-full"
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                >
                  <div className="text-center py-16">
                    <div className="w-20 h-20 bg-bone/5 rounded-full flex items-center justify-center mx-auto mb-6 border border-bone/10">
                      <Newspaper className="w-10 h-10 text-ember" />
                    </div>
                    <h3 className="text-2xl font-bold text-bone mb-3">
                      No News Yet
                    </h3>
                    <p className="text-bone/60 max-w-md mx-auto">
                      We'll share exciting updates and achievements here soon.
                      Stay tuned!
                    </p>
                  </div>
                </motion.div>
              )}
            </motion.div>
          </div>
        </section>
      </main>

      <FooterSection />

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

import { SmartImage } from '@/components/ui/smart-image';
import { SectionHeader } from '@/components/home/SectionHeader';
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  ArrowRight,
  Clock,
  Newspaper,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { motion, Variants } from 'framer-motion';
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

const containerVariants: Variants = {
  hidden: {},
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.2 },
  },
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.4, 0, 0.2, 1] },
  },
};

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

export default function NewsSection() {
  const navigate = useNavigate();
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Enhanced data fetching with retry mechanism
  const {
    data: news = [],
    isLoading: loading,
    error,
    refresh,
  } = useEnhancedQuery({
    queryKey: ['news', 'public', 'published'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('news')
        .select(
          'id, title, short_description, date, image_url, status, created_by'
        )
        .eq('status', 'Published')
        .order('date', { ascending: false })
        .limit(6);

      if (error) throw error;
      return (data as NewsItem[]) || [];
    },
    enableRealtime: true,
    realtimeTable: 'news',
    staleTime: 1000 * 60 * 2, // 2 minutes for news
    retryAttempts: 3,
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
    <section
      id="news"
      className="section-shell gs-section"
    >
      {/* Decorative Blurs */}

      <div className="section-stack relative z-10">
        {/* Header */}
        <SectionHeader
          eyebrow="Latest Updates"
          title="News &"
          accent="Highlights"
          description="Stay updated with the latest announcements, achievements, and inspiring moments from Ghatak Sports Academy."
        />

        {/* Error State */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 p-4 bg-ember/20 border border-ember/30 rounded-sm max-w-2xl mx-auto"
          >
            <div className="flex items-center gap-3 text-ember">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <div className="flex-1">
                <p className="font-medium">Failed to load news</p>
                <p className="text-sm text-ember/80 mt-1">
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
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.05 }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5"
        >
          {loading ? (
            Array.from({ length: 6 }).map((_, idx) => (
              <motion.div
                key={idx}
                variants={cardVariants}
                className="bg-ink-elevated/60 rounded-md border border-ink-line/50 overflow-hidden animate-pulse"
              >
                <div className="h-48 bg-ink-elevated" />
                <div className="p-6 space-y-4">
                  <div className="h-4 w-20 bg-ink-elevated rounded" />
                  <div className="h-6 w-full bg-ink-elevated rounded" />
                  <div className="h-4 w-3/4 bg-ink-elevated rounded" />
                  <div className="h-4 w-1/2 bg-ink-elevated rounded" />
                </div>
              </motion.div>
            ))
          ) : news.length > 0 ? (
            news.map((item) => (
              <motion.div
                key={item.id}
                variants={cardVariants}
                className="group bg-ink-elevated/60 rounded-md border border-ink-line/50 overflow-hidden hover:border-ember/60 transition-all duration-300 transform hover:-translate-y-2 flex flex-col h-full"
              >
                {/* Image */}
                <div className="relative h-48 sm:h-56 overflow-hidden">
                  {item.image_url ? (
                    <SmartImage
                          src={item.image_url}
                          alt={item.title}
                          telemetryContext="home-newssection"
                          imgClassName="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                  ) : (
                    <div className="w-full h-full bg-ink-elevated/60 flex items-center justify-center flex-col">
                      <Newspaper className="w-12 h-12 text-ember/50 mb-2" />
                      <span className="text-bone/60 text-sm font-medium">
                        No Image
                      </span>
                    </div>
                  )}
                  <div className="absolute top-3 left-3 sm:top-4 sm:left-4 bg-ink-deep/60 border border-ink-line/50 rounded-lg px-2.5 py-1 sm:px-3 sm:py-1.5 flex items-center gap-2 text-bone text-xs sm:text-sm font-semibold">
                    <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-ember" />
                    {formatDate(item.date)}
                  </div>
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-ink-elevated" />
                </div>

                {/* Content */}
                <div className="p-5 sm:p-6 flex flex-col flex-grow">
                  <div className="flex items-center gap-2 text-bone/60 text-xs sm:text-sm mb-2 sm:mb-3 font-medium">
                    <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-ember" />
                    <span>Recently published</span>
                  </div>

                  <h3 className="text-lg sm:text-xl gs-display text-bone mb-2 sm:mb-3 line-clamp-2 group-hover:text-ember transition-colors duration-300">
                    {item.title}
                  </h3>

                  <p className="text-bone/60 text-sm leading-relaxed line-clamp-3 mb-4 flex-grow">
                    {item.short_description || 'No description available'}
                  </p>

                  <button
                    onClick={() => handleReadMore(item)}
                    className="flex items-center gap-2 text-ember font-bold text-sm group-hover:gap-3 transition-all duration-300 mt-auto hover:text-ember"
                  >
                    <span>Read more</span>
                    <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 transform group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </motion.div>
            ))
          ) : (
            <motion.div variants={cardVariants} className="col-span-full">
              <div className="text-center py-12 sm:py-16">
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-ember/10 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
                  <Newspaper className="w-8 h-8 sm:w-10 sm:h-10 text-ember" />
                </div>
                <h3 className="text-xl sm:text-2xl gs-display text-bone mb-2 sm:mb-3">
                  No News Yet
                </h3>
                <p className="text-bone/60 max-w-md mx-auto text-sm sm:text-base">
                  We'll share exciting updates and achievements here soon. Stay
                  tuned!
                </p>
              </div>
            </motion.div>
          )}
        </motion.div>

        {/* CTA */}
        {news.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="text-center mt-12 md:mt-16"
          >
            <button
              onClick={() => navigate('/news')}
              className="gs-btn gap-2 px-8 py-3"
            >
              <span>View All News</span>
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </motion.div>
        )}
      </div>

      <NewsModal
        news={selectedNews}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onViewFullPage={handleViewFullPage}
      />
    </section>
  );
}

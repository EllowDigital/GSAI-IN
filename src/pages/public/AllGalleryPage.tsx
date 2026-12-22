import PublicPageIntro from '@/components/public/PublicPageIntro';
import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Images,
  X,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  AlertCircle,
  Search,
  Filter,
  Grid3X3,
  Grid2X2,
  ArrowLeft,
  Calendar,
  Tag,
  SortAsc,
  SortDesc,
} from 'lucide-react';
import { useGalleryQuery } from '@/hooks/useEnhancedQuery';
import { formatErrorForDisplay } from '@/utils/errorHandling';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import Navbar from '@/components/layout/Navbar';
import FooterSection from '@/components/layout/FooterSection';
import { Seo } from '@/components/seo/Seo';
import { optimizeSupabaseImageUrl } from '@/utils/supabaseImage';

type GalleryImage = {
  id: string;
  image_url: string;
  caption?: string | null;
  tag?: string | null;
  created_at?: string | null;
};

export default function AllGalleryPage() {
  const [selectedImage, setSelectedImage] = useState<GalleryImage | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest'>('newest');
  const [gridSize, setGridSize] = useState<'small' | 'large'>('large');

  const {
    data: allImages = [],
    isLoading: loading,
    error,
    refresh,
  } = useGalleryQuery();

  // Get unique tags for filtering
  const uniqueTags = useMemo(() => {
    const tags = allImages
      .map((img) => img.tag)
      .filter(Boolean)
      .reduce((acc, tag) => {
        if (tag && !acc.includes(tag)) acc.push(tag);
        return acc;
      }, [] as string[]);
    return tags;
  }, [allImages]);

  // Filter and sort images
  const filteredImages = useMemo(() => {
    const filtered = allImages.filter((img) => {
      const matchesSearch =
        !searchTerm ||
        img.caption?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        img.tag?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesTag = selectedTag === 'all' || img.tag === selectedTag;
      return matchesSearch && matchesTag;
    });

    // Sort images
    filtered.sort((a, b) => {
      const dateA = new Date(a.created_at || '').getTime();
      const dateB = new Date(b.created_at || '').getTime();
      return sortBy === 'newest' ? dateB - dateA : dateA - dateB;
    });

    return filtered;
  }, [allImages, searchTerm, selectedTag, sortBy]);

  const openLightbox = (image: GalleryImage, index: number) => {
    setSelectedImage(image);
    setCurrentIndex(index);
  };

  const closeLightbox = () => {
    setSelectedImage(null);
  };

  // Manage document body overflow when lightbox opens/closes to avoid modifying
  // global state directly inside event handlers (satisfies eslint immutability rule)
  React.useEffect(() => {
    if (selectedImage) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [selectedImage]);

  const navigateImage = (direction: 'prev' | 'next') => {
    const newIndex =
      direction === 'next'
        ? (currentIndex + 1) % filteredImages.length
        : (currentIndex - 1 + filteredImages.length) % filteredImages.length;

    setCurrentIndex(newIndex);
    setSelectedImage(filteredImages[newIndex]);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
        delayChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20, scale: 0.95 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.4,
        ease: 'easeOut' as const,
      },
    },
  };

  return (
    <>
      <Seo
        title="Gallery - Academy Moments"
        description="Explore our complete collection of academy moments, training sessions, events, and achievements. Discover the energy and community spirit that defines our academy."
        canonical="/gallery"
        keywords={[
          'martial arts academy',
          'gallery',
          'training photos',
          'events',
          'achievements',
          'community',
        ]}
      />

      <Navbar />

      <div className="min-h-dvh bg-ink-deep text-bone">
        {/* Header Section */}
        <section className="pt-28 md:pt-32 pb-8 md:pb-10 px-4 md:px-6 lg:px-8 relative overflow-hidden">
          {/* Background elements */}
          <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
            <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-ember/10 rounded-full blur-[120px]" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-ember/10 rounded-full blur-[120px]" />
          </div>

          <div className="max-w-7xl mx-auto relative z-10">
            {/* Back Button */}
            <motion.div
              className="mb-8 md:mb-12"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Button
                asChild
                variant="outline"
                size="sm"
                className="bg-bone/5 border-bone/10 hover:bg-bone/10 text-bone/75 hover:text-bone transition-colors"
              >
                <Link to="/#gallery">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Home
                </Link>
              </Button>
            </motion.div>

            {/* Header Content */}
            <PublicPageIntro
              embedded
              eyebrow="Life at the academy"
              title="Academy"
              accent="Moments"
              description="Explore training sessions, competitions and achievements. Witness the journey of our academy community."
            />

            {/* Stats */}
            <motion.div
              className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6 mb-12 md:mb-16"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
            >
              <div className="text-center p-6 bg-bone/5 backdrop-blur-sm rounded-2xl border border-bone/10 hover:border-ember/30 transition-colors group">
                <div className="text-3xl md:text-4xl font-bold text-bone mb-2 group-hover:text-ember transition-colors">
                  {allImages.length}
                </div>
                <div className="text-sm text-bone/45 uppercase tracking-wider font-medium">
                  Total Images
                </div>
              </div>
              <div className="text-center p-6 bg-bone/5 backdrop-blur-sm rounded-2xl border border-bone/10 hover:border-ember/30 transition-colors group">
                <div className="text-3xl md:text-4xl font-bold text-bone mb-2 group-hover:text-ember transition-colors">
                  {uniqueTags.length}
                </div>
                <div className="text-sm text-bone/45 uppercase tracking-wider font-medium">
                  Categories
                </div>
              </div>
              <div className="text-center p-6 bg-bone/5 backdrop-blur-sm rounded-2xl border border-bone/10 hover:border-ember/30 transition-colors group">
                <div className="text-3xl md:text-4xl font-bold text-bone mb-2 group-hover:text-ember transition-colors">
                  {filteredImages.length}
                </div>
                <div className="text-sm text-bone/45 uppercase tracking-wider font-medium">
                  Filtered Results
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Controls Section */}
        <section className="pb-8 md:pb-12 px-4 md:px-6 lg:px-8 relative z-10">
          <div className="max-w-7xl mx-auto">
            <motion.div
              className="bg-ink/80 backdrop-blur-xl rounded-2xl border border-bone/10 p-6 mb-8 md:mb-12 shadow-2xl shadow-ink-deep/50"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Search */}
                <div className="relative group">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-bone/45 group-focus-within:text-ember transition-colors" />
                  <Input
                    placeholder="Search images..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 bg-bone/5 border-bone/10 text-bone placeholder:text-bone/45 focus:border-ember/50 focus:ring-ember/20 h-11 transition-all"
                  />
                </div>

                {/* Tag Filter */}
                <Select value={selectedTag} onValueChange={setSelectedTag}>
                  <SelectTrigger className="bg-bone/5 border-bone/10 text-bone h-11 focus:ring-ember/20 focus:border-ember/50">
                    <div className="flex items-center">
                      <Filter className="w-4 h-4 mr-2 text-bone/45" />
                      <SelectValue placeholder="Filter by tag" />
                    </div>
                  </SelectTrigger>
                  <SelectContent className="bg-ink border-bone/10 text-bone">
                    <SelectItem
                      value="all"
                      className="focus:bg-bone/10 focus:text-bone"
                    >
                      All Categories
                    </SelectItem>
                    {uniqueTags.map((tag) => (
                      <SelectItem
                        key={tag}
                        value={tag}
                        className="focus:bg-bone/10 focus:text-bone"
                      >
                        {tag}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Sort */}
                <Select
                  value={sortBy}
                  onValueChange={(value: 'newest' | 'oldest') =>
                    setSortBy(value)
                  }
                >
                  <SelectTrigger className="bg-bone/5 border-bone/10 text-bone h-11 focus:ring-ember/20 focus:border-ember/50">
                    <div className="flex items-center">
                      {sortBy === 'newest' ? (
                        <SortDesc className="w-4 h-4 mr-2 text-bone/45" />
                      ) : (
                        <SortAsc className="w-4 h-4 mr-2 text-bone/45" />
                      )}
                      <SelectValue />
                    </div>
                  </SelectTrigger>
                  <SelectContent className="bg-ink border-bone/10 text-bone">
                    <SelectItem
                      value="newest"
                      className="focus:bg-bone/10 focus:text-bone"
                    >
                      Newest First
                    </SelectItem>
                    <SelectItem
                      value="oldest"
                      className="focus:bg-bone/10 focus:text-bone"
                    >
                      Oldest First
                    </SelectItem>
                  </SelectContent>
                </Select>

                {/* Grid Size */}
                <div className="flex rounded-lg bg-bone/5 border border-bone/10 p-1 h-11">
                  <button
                    onClick={() => setGridSize('large')}
                    className={`flex-1 flex items-center justify-center rounded transition-all duration-200 ${
                      gridSize === 'large'
                        ? 'bg-bone/10 text-ember shadow-sm'
                        : 'text-bone/45 hover:text-bone hover:bg-bone/5'
                    }`}
                  >
                    <Grid2X2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setGridSize('small')}
                    className={`flex-1 flex items-center justify-center rounded transition-all duration-200 ${
                      gridSize === 'small'
                        ? 'bg-bone/10 text-ember shadow-sm'
                        : 'text-bone/45 hover:text-bone hover:bg-bone/5'
                    }`}
                  >
                    <Grid3X3 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Active Filters */}
              {(searchTerm || selectedTag !== 'all') && (
                <div className="flex flex-wrap gap-2 mt-6 pt-4 border-t border-bone/10">
                  {searchTerm && (
                    <Badge
                      variant="secondary"
                      className="bg-ember/10 text-ember border-ember/20 text-xs px-3 py-1"
                    >
                      Search: "{searchTerm}"
                      <button
                        onClick={() => setSearchTerm('')}
                        className="ml-2 inline-flex items-center justify-center p-2 rounded focus:outline-none hover:text-ember transition-colors"
                        aria-label="Clear search"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </Badge>
                  )}
                  {selectedTag !== 'all' && (
                    <Badge
                      variant="secondary"
                      className="bg-ember/10 text-ember border-ember/20 text-xs px-3 py-1"
                    >
                      Tag: {selectedTag}
                      <button
                        onClick={() => setSelectedTag('all')}
                        className="ml-2 inline-flex items-center justify-center p-2 rounded focus:outline-none hover:text-ember transition-colors"
                        aria-label="Clear tag filter"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </Badge>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        </section>

        {/* Gallery Content */}
        <section className="pb-20 md:pb-32 px-4 md:px-6 lg:px-8 relative z-10">
          <div className="max-w-7xl mx-auto">
            {/* Error State */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-8 p-6 bg-ember/10 border border-ember/20 rounded-2xl"
              >
                <div className="flex items-center gap-4 text-ember">
                  <AlertCircle className="w-6 h-6 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="font-bold text-base md:text-lg">
                      Failed to load gallery images
                    </p>
                    <p className="text-sm text-ember/80 mt-1">
                      {formatErrorForDisplay(error)}
                    </p>
                  </div>
                  <Button
                    onClick={() => refresh()}
                    variant="outline"
                    size="sm"
                    className="border-ember/20 text-ember hover:bg-ember/10 hover:text-ember"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Retry
                  </Button>
                </div>
              </motion.div>
            )}

            {/* Loading State */}
            {loading ? (
              <div className="flex justify-center items-center py-20 md:py-32">
                <div className="relative">
                  <div className="w-16 h-16 border-4 border-bone/10 rounded-full animate-spin border-t-yellow-500"></div>
                  <div className="absolute inset-0 w-16 h-16 border-4 border-transparent rounded-full animate-ping border-t-red-500/50"></div>
                </div>
              </div>
            ) : filteredImages.length === 0 ? (
              <motion.div
                className="text-center py-20 md:py-32 px-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-bone/5 flex items-center justify-center">
                  <Images className="w-10 h-10 text-bone/45" />
                </div>
                <h3 className="text-2xl md:text-3xl font-bold text-bone mb-4">
                  {searchTerm || selectedTag !== 'all'
                    ? 'No Results Found'
                    : 'No Images Yet'}
                </h3>
                <p className="text-base text-bone/60 max-w-md mx-auto mb-8">
                  {searchTerm || selectedTag !== 'all'
                    ? 'Try adjusting your search terms or filters'
                    : 'Check back soon for amazing moments from our academy!'}
                </p>
                {(searchTerm || selectedTag !== 'all') && (
                  <Button
                    onClick={() => {
                      setSearchTerm('');
                      setSelectedTag('all');
                    }}
                    variant="outline"
                    className="border-bone/10 text-bone hover:bg-bone/10"
                  >
                    Clear Filters
                  </Button>
                )}
              </motion.div>
            ) : (
              <motion.div
                className={`grid gap-4 md:gap-6 ${
                  gridSize === 'large'
                    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                    : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'
                }`}
                variants={containerVariants}
                initial="hidden"
                animate="visible"
              >
                {filteredImages.map((img, index) => (
                  <motion.div
                    key={img.id}
                    variants={itemVariants}
                    className="group relative overflow-hidden rounded-xl md:rounded-2xl bg-ink border border-bone/5 shadow-lg hover:shadow-none transition-all duration-500 cursor-pointer"
                    onClick={() => openLightbox(img, index)}
                    whileHover={{ y: -4, scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div
                      className={`relative overflow-hidden bg-bone/5 ${
                        gridSize === 'large' ? 'aspect-[4/3]' : 'aspect-square'
                      }`}
                    >
                      <img
                        src={optimizeSupabaseImageUrl(img.image_url, {
                          width: gridSize === 'large' ? 1200 : 700,
                          height: gridSize === 'large' ? 900 : 700,
                          quality: 72,
                          format: 'webp',
                          resize: 'cover',
                        })}
                        alt={
                          img.caption || `Academy gallery image ${index + 1}`
                        }
                        loading="lazy"
                        decoding="async"
                        sizes={
                          gridSize === 'large'
                            ? '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'
                            : '(min-width: 1280px) 20vw, (min-width: 768px) 25vw, 50vw'
                        }
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-ink-deep/80 via-ink-deep/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 transform scale-90 group-hover:scale-100">
                        <div className="bg-bone/10 backdrop-blur-md rounded-full p-3 border border-bone/20 text-bone hover:bg-ember hover:border-ember transition-colors">
                          <Images className="w-6 h-6" />
                        </div>
                      </div>
                    </div>

                    {/* Image Info */}
                    {(img.caption || img.tag) && gridSize === 'large' && (
                      <div className="p-4 md:p-5">
                        {img.caption && (
                          <p className="text-bone/75 font-medium text-sm md:text-base leading-relaxed line-clamp-2 mb-3 group-hover:text-bone transition-colors">
                            {img.caption}
                          </p>
                        )}
                        {img.tag && (
                          <Badge
                            variant="secondary"
                            className="text-xs bg-bone/5 text-bone/60 border-bone/10 group-hover:border-ember/30 group-hover:text-ember transition-colors"
                          >
                            <Tag className="w-3 h-3 mr-1.5" />
                            {img.tag}
                          </Badge>
                        )}
                      </div>
                    )}

                    {/* Tag overlay for small grid */}
                    {img.tag && gridSize === 'small' && (
                      <div className="absolute top-2 left-2">
                        <Badge
                          variant="secondary"
                          className="text-[10px] bg-ink-deep/60 text-bone backdrop-blur-sm px-2 py-0.5 border-none"
                        >
                          {img.tag}
                        </Badge>
                      </div>
                    )}

                    {/* Date overlay */}
                    {img.created_at && (
                      <div className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <div className="bg-ink-deep/60 backdrop-blur-sm text-bone/75 text-xs px-2.5 py-1 rounded-full flex items-center border border-bone/10">
                          <Calendar className="w-3 h-3 mr-1.5 text-ember" />
                          {new Date(img.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    )}
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>
        </section>

        {/* Lightbox Modal */}
        <AnimatePresence>
          {selectedImage && (
            <motion.div
              className="fixed inset-0 z-50 bg-ink-deep/95 backdrop-blur-xl flex items-center justify-center p-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeLightbox}
            >
              {/* Close Button */}
              <button
                onClick={closeLightbox}
                className="absolute top-4 right-4 md:top-8 md:right-8 z-60 p-2 md:p-3 bg-bone/5 hover:bg-ember/20 border border-bone/10 hover:border-ember/50 rounded-full transition-all duration-300 backdrop-blur-sm group"
                aria-label="Close gallery"
              >
                <X className="w-5 h-5 md:w-6 md:h-6 lg:w-8 lg:h-8 text-bone/60 group-hover:text-ember transition-colors" />
              </button>

              {/* Navigation Buttons */}
              {filteredImages.length > 1 && (
                <>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigateImage('prev');
                    }}
                    className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 z-60 p-2 md:p-3 lg:p-4 bg-bone/5 hover:bg-ember/20 border border-bone/10 hover:border-ember/50 rounded-full transition-all duration-300 backdrop-blur-sm group"
                    aria-label="Previous image"
                  >
                    <ChevronLeft className="w-5 h-5 md:w-6 md:h-6 lg:w-8 lg:h-8 text-bone/60 group-hover:text-ember transition-colors" />
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      navigateImage('next');
                    }}
                    className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 z-60 p-2 md:p-3 lg:p-4 bg-bone/5 hover:bg-ember/20 border border-bone/10 hover:border-ember/50 rounded-full transition-all duration-300 backdrop-blur-sm group"
                    aria-label="Next image"
                  >
                    <ChevronRight className="w-5 h-5 md:w-6 md:h-6 lg:w-8 lg:h-8 text-bone/60 group-hover:text-ember transition-colors" />
                  </button>
                </>
              )}

              {/* Image Container */}
              <motion.div
                className="relative max-w-6xl max-h-[85vh] mx-auto"
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                transition={{ duration: 0.3 }}
                onClick={(e) => e.stopPropagation()}
              >
                <img
                  src={optimizeSupabaseImageUrl(selectedImage.image_url, {
                    width: 2200,
                    height: 1500,
                    quality: 80,
                    format: 'webp',
                    resize: 'contain',
                  })}
                  alt={selectedImage.caption || 'Gallery image'}
                  className="max-w-full max-h-full object-contain rounded-xl md:rounded-2xl shadow-2xl shadow-ink-deep/50 border border-bone/10"
                  decoding="async"
                />

                {/* Image Info Overlay */}
                {(selectedImage.caption || selectedImage.tag) && (
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-ink-deep via-ink-deep/80 to-transparent p-6 md:p-8 lg:p-10 rounded-b-xl md:rounded-b-2xl backdrop-blur-sm">
                    {selectedImage.caption && (
                      <p className="text-bone text-sm md:text-lg lg:text-xl font-bold leading-relaxed mb-3">
                        {selectedImage.caption}
                      </p>
                    )}
                    <div className="flex items-center gap-4 text-bone/75 text-xs md:text-sm">
                      {selectedImage.tag && (
                        <div className="flex items-center px-2 py-1 rounded-md bg-bone/10 border border-bone/10">
                          <Tag className="w-3 h-3 md:w-4 md:h-4 mr-2 text-ember" />
                          {selectedImage.tag}
                        </div>
                      )}
                      {selectedImage.created_at && (
                        <div className="flex items-center">
                          <Calendar className="w-3 h-3 md:w-4 md:h-4 mr-2 text-ember" />
                          {new Date(
                            selectedImage.created_at
                          ).toLocaleDateString()}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>

              {/* Image Counter */}
              <div className="absolute bottom-4 md:bottom-6 lg:bottom-8 left-1/2 -translate-x-1/2 px-4 md:px-6 py-2 md:py-3 bg-ink-deep/50 backdrop-blur-md rounded-full border border-bone/10 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-ember animate-pulse" />
                <span className="text-bone text-xs md:text-sm lg:text-base font-medium tracking-widest">
                  {currentIndex + 1} / {filteredImages.length}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <FooterSection />
    </>
  );
}

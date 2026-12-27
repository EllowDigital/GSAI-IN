import { SectionHeader } from '@/components/home/SectionHeader';
import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Camera,
  X,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  ImageIcon,
  ArrowRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useGalleryQuery } from '@/hooks/usePublicContent';

import { SmartImage } from '@/components/ui/smart-image';

export default function GallerySection() {
  const navigate = useNavigate();
  const { data: images, isLoading, error, refetch } = useGalleryQuery();
  const galleryImages = images ?? [];
  const [selectedImageIndex, setSelectedImageIndex] = React.useState<
    number | null
  >(null);

  const handleImageClick = (index: number) => {
    setSelectedImageIndex(index);
  };

  const handleCloseLightbox = () => {
    setSelectedImageIndex(null);
  };

  const handleNextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedImageIndex !== null) {
      setSelectedImageIndex((prev) =>
        prev === null || prev === galleryImages.length - 1 ? 0 : prev + 1
      );
    }
  };

  const handlePrevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedImageIndex !== null) {
      setSelectedImageIndex((prev) =>
        prev === null || prev === 0 ? galleryImages.length - 1 : prev - 1
      );
    }
  };

  // Keyboard navigation
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedImageIndex === null) return;
      if (e.key === 'Escape') handleCloseLightbox();
      if (e.key === 'ArrowRight')
        setSelectedImageIndex((prev) =>
          prev === null || prev === galleryImages.length - 1 ? 0 : prev + 1
        );
      if (e.key === 'ArrowLeft')
        setSelectedImageIndex((prev) =>
          prev === null || prev === 0 ? galleryImages.length - 1 : prev - 1
        );
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedImageIndex, galleryImages.length]);

  const variants = {
    container: {
      hidden: {},
      visible: {
        opacity: 1,
        transition: { staggerChildren: 0.1, delayChildren: 0.2 },
      },
    },
    item: {
      hidden: { opacity: 0, scale: 0.8 },
      visible: { opacity: 1, scale: 1, transition: { duration: 0.5 } },
    },
    header: {
      hidden: { opacity: 0, y: 30 },
      visible: { opacity: 1, y: 0, transition: { duration: 0.6 } },
    },
  };

  return (
    <section id="gallery" className="section-shell gs-section">
      {/* Decorative Elements */}

      <div className="section-stack relative z-10">
        {/* Header */}
        <SectionHeader
          eyebrow="Our Gallery"
          title="Academy"
          accent="Moments"
          description="A glimpse into our training sessions, tournaments, and the vibrant community at Ghatak Sports Academy."
        />

        {/* Loading State */}
        {isLoading && (
          <div
            className="grid grid-cols-2 gap-4 md:grid-cols-4"
            role="status"
            aria-label="Loading gallery"
          >
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="aspect-square animate-pulse rounded-md bg-ink-elevated"
              />
            ))}
          </div>
        )}

        {/* Error State */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12 sm:py-16"
          >
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-ember/10 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
              <ImageIcon className="w-8 h-8 sm:w-10 sm:h-10 text-ember" />
            </div>
            <h3 className="text-xl sm:text-2xl gs-display text-bone mb-2 sm:mb-3">
              Unable to Load Gallery
            </h3>
            <p className="text-bone/60 mb-4 sm:mb-6 max-w-md mx-auto text-sm sm:text-base">
              {error.message}
            </p>
            <button
              onClick={() => refetch()}
              className="gs-btn justify-center gap-2"
            >
              Try Again
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        )}

        {/* Empty State */}
        {!error && !isLoading && galleryImages.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12 sm:py-16"
          >
            <div className="w-20 h-20 sm:w-24 sm:h-24 bg-ember/10 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
              <Camera className="w-10 h-10 sm:w-12 sm:h-12 text-ember" />
            </div>
            <h3 className="text-xl sm:text-2xl gs-display text-bone mb-2 sm:mb-3">
              Gallery Empty
            </h3>
            <p className="text-bone/60 max-w-md mx-auto mb-4 sm:mb-6 text-sm sm:text-base">
              We're capturing new moments. Check back soon!
            </p>
          </motion.div>
        )}

        {/* Gallery Grid */}
        {galleryImages.length > 0 && (
          <motion.div
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6"
            variants={variants.container}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.01 }}
          >
            {galleryImages.slice(0, 8).map((image, idx) => (
              <motion.div
                key={image.id}
                className={`group relative overflow-hidden rounded-md cursor-pointer border border-ink-line/50 ${
                  idx === 0 || idx === 7 ? 'md:col-span-2 md:row-span-2' : ''
                }`}
                variants={variants.item}
                role="button"
                tabIndex={0}
                aria-label={`View photo ${idx + 1}: ${image.caption || 'Ghatak Sports Academy'}`}
                onClick={() => handleImageClick(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleImageClick(idx);
                  }
                }}
                whileHover={{ y: -5 }}
              >
                <div
                  className={`relative w-full h-full ${
                    idx === 0 || idx === 7 ? 'aspect-[4/3]' : 'aspect-square'
                  }`}
                >
                  <SmartImage
                    src={image.image_url}
                    transform={{
                      width: idx === 0 || idx === 7 ? 1200 : 800,
                      height: idx === 0 || idx === 7 ? 900 : 800,
                      quality: 72,
                      format: 'webp',
                      resize: 'cover',
                    }}
                    srcSetWidths={
                      idx === 0 || idx === 7
                        ? [600, 900, 1200, 1600]
                        : [320, 480, 640, 800]
                    }
                    alt={image.caption || 'Gallery Image'}
                    telemetryContext="gallery-grid"
                    imgClassName="object-cover transition-transform duration-700 group-hover:scale-110"
                    sizes={
                      idx === 0 || idx === 7
                        ? '(min-width: 768px) 66vw, 100vw'
                        : '(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw'
                    }
                  />
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4 sm:p-6 bg-ink-elevated">
                    <p className="text-bone font-medium text-sm sm:text-lg transform translate-y-4 group-hover:translate-y-0 transition-transform duration-300">
                      {image.caption || 'Ghatak Sports Academy'}
                    </p>
                    <div className="w-8 sm:w-12 h-1 mt-2 sm:mt-3 rounded-full transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left bg-ink-elevated" />
                  </div>
                  <div className="absolute top-3 right-3 sm:top-4 sm:right-4 bg-ink-deep/40 p-1.5 sm:p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover:bg-ink-deep/60 border border-ink-line/50">
                    <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5 text-ember" />
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* View All Button */}
        {galleryImages.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.4 }}
            className="text-center mt-12 md:mt-16"
          >
            <button
              onClick={() => navigate('/gallery')}
              className="gs-btn px-8 py-3"
            >
              View Full Gallery
            </button>
          </motion.div>
        )}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {selectedImageIndex !== null && galleryImages[selectedImageIndex] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-ink-deep/95 backdrop-blur-xl flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Gallery viewer"
            onClick={handleCloseLightbox}
          >
            <button
              className="absolute top-4 right-4 sm:top-6 sm:right-6 text-bone/70 hover:text-bone p-2 rounded-full hover:bg-ink-elevated transition-colors z-50"
              aria-label="Close gallery"
              onClick={handleCloseLightbox}
            >
              <X className="w-6 h-6 sm:w-8 sm:h-8" />
            </button>

            <button
              className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 text-bone/70 hover:text-bone p-2 sm:p-3 rounded-full hover:bg-ink-elevated transition-colors z-50"
              aria-label="Previous image"
              onClick={handlePrevImage}
            >
              <ChevronLeft className="w-8 h-8 sm:w-10 sm:h-10" />
            </button>

            <button
              className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 text-bone/70 hover:text-bone p-2 sm:p-3 rounded-full hover:bg-ink-elevated transition-colors z-50"
              aria-label="Next image"
              onClick={handleNextImage}
            >
              <ChevronRight className="w-8 h-8 sm:w-10 sm:h-10" />
            </button>

            <motion.div
              key={selectedImageIndex}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="relative max-w-5xl max-h-[85vh] w-full flex flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="max-w-full max-h-[80vh] w-full min-h-[40vh] flex items-center justify-center">
                <SmartImage
                  src={galleryImages[selectedImageIndex].image_url}
                  transform={{
                    width: 1800,
                    height: 1200,
                    quality: 78,
                    format: 'webp',
                    resize: 'contain',
                  }}
                  srcSetWidths={[800, 1200, 1800]}
                  sizes="100vw"
                  alt={galleryImages[selectedImageIndex].caption || 'Gallery'}
                  loading="eager"
                  maxRetries={3}
                  telemetryContext="gallery-lightbox"
                  imgClassName="object-contain rounded-lg shadow-2xl max-h-[80vh]"
                  renderError={(retry) => (
                    <div className="flex flex-col items-center justify-center gap-3 p-8 sm:p-12 bg-ink-elevated/60 border border-ink-line/50 rounded-md text-center max-w-md">
                      <div className="w-14 h-14 rounded-full bg-ember/15 flex items-center justify-center">
                        <ImageIcon className="w-7 h-7 text-ember" />
                      </div>
                      <h4 className="text-bone font-semibold text-lg">
                        We couldn't load this image
                      </h4>
                      <p className="text-bone/60 text-sm">
                        The image may be temporarily unavailable. Try again,
                        skip to the next photo, or close the viewer.
                      </p>
                      <div className="flex flex-wrap justify-center gap-2 mt-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            retry();
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-ink-elevated hover:bg-bone/15 border border-bone/15 text-bone text-sm font-semibold"
                        >
                          Retry
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleNextImage(e);
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-bone text-sm font-semibold bg-ink-elevated"
                        >
                          Next
                          <ChevronRight className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCloseLightbox();
                          }}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-bone/15 text-bone/80 hover:text-bone text-sm font-semibold"
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  )}
                />
              </div>
              {galleryImages[selectedImageIndex].caption && (
                <div className="mt-4 text-bone text-center text-base sm:text-lg font-medium bg-ink-deep/50 px-4 py-2 rounded-full">
                  {galleryImages[selectedImageIndex].caption}
                </div>
              )}
              <div className="mt-2 text-bone/50 text-sm">
                {selectedImageIndex + 1} / {galleryImages.length}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

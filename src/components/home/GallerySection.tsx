import {
  PublicSkeleton,
  ListingNotice,
} from '@/components/public/PublicLoading';
import { GalleryViewer } from '@/components/modals/GalleryViewer';
import { SectionHeader } from '@/components/home/SectionHeader';
import React from 'react';

import { Maximize2, ImageIcon, ArrowRight, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useGalleryQuery } from '@/hooks/usePublicContent';

import { SmartImage } from '@/components/ui/smart-image';

export default function GallerySection() {
  const navigate = useNavigate();
  const {
    data: images,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGalleryQuery();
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

  return (
    <section id="gallery" className="feed-content">
      {/* Decorative Elements */}

      <div className="section-stack relative z-10">
        {/* Header */}
        <SectionHeader
          compact
          eyebrow="Our Gallery"
          title="Academy"
          accent="Moments"
          description="A glimpse into our training sessions, tournaments, and the vibrant community at Ghatak Sports Academy India."
        />

        {isLoading ? (
          <PublicSkeleton label="gallery" layout="mosaic" />
        ) : (
          !galleryImages.length && (
            <ListingNotice
              empty="No photos yet"
              label="gallery"
              busy={isFetching}
              retry={error ? () => void refetch() : undefined}
            />
          )
        )}
        {/* Gallery Grid */}
        {galleryImages.length > 0 && (
          <div className="home-gallery">
            {galleryImages.slice(0, 5).map((image, idx) => (
              <div
                key={image.id}
                className={`group gs-card overflow-hidden cursor-pointer ${
                  idx === 0 ? 'gallery-feature' : ''
                }`}

                role="button"
                tabIndex={0}
                aria-label={`View photo ${idx + 1}: ${image.caption || 'Ghatak Sports Academy India'}`}
                onClick={() => handleImageClick(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleImageClick(idx);
                  }
                }}
              >
                <div
                  className={`relative w-full h-full ${
                    idx === 0 ? 'aspect-[4/3]' : 'aspect-square'
                  }`}
                >
                  <SmartImage
                    errorFallback={
                      <span className="flex h-full items-center justify-center bg-ink-elevated p-3 text-center text-sm text-bone/70">
                        Image unavailable
                      </span>
                    }
                    src={image.image_url}
                    transform={{
                      width: idx === 0 ? 1200 : 800,
                      height: idx === 0 ? 900 : 800,
                      quality: 72,
                      format: 'webp',
                      resize: 'cover',
                    }}
                    srcSetWidths={
                      idx === 0 ? [600, 900, 1200, 1600] : [320, 480, 640, 800]
                    }
                    alt={
                      image.caption ||
                      image.tag ||
                      'Ghatak Sports Academy India gallery photo'
                    }
                    telemetryContext="gallery-grid"
                    imgClassName="object-cover transition-transform duration-700 group-hover:scale-[1.035]"
                    sizes={
                      idx === 0
                        ? '(min-width: 768px) 50vw, 100vw'
                        : '(min-width: 768px) 25vw, 50vw'
                    }
                  />
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4 sm:p-6 bg-gradient-to-t from-ink-deep/95 to-transparent group-focus-visible:opacity-100">
                    <p className="text-bone font-medium text-sm sm:text-lg transform translate-y-4 group-hover:translate-y-0 group-focus-visible:translate-y-0 transition-transform duration-300">
                      {image.caption || 'Ghatak Sports Academy India'}
                    </p>
                    <div className="w-8 sm:w-12 h-1 mt-2 sm:mt-3 rounded-full transform scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-left bg-ink-elevated" />
                  </div>
                  <div className="absolute top-3 right-3 sm:top-4 sm:right-4 bg-ink-deep/40 p-1.5 sm:p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300 hover:bg-ink-deep/60 border border-ink-line/50">
                    <Maximize2 className="w-4 h-4 sm:w-5 sm:h-5 text-ember" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* View All Button */}
        {galleryImages.length > 0 && (
          <div className="text-center mt-6 sm:mt-8">
            <button
              onClick={() => navigate('/gallery')}
              className="gs-btn px-8 py-3"
            >
              View Full Gallery
            </button>
          </div>
        )}
      </div>

      {/* Lightbox */}
      {selectedImageIndex !== null && galleryImages[selectedImageIndex] && (
        <GalleryViewer
          index={selectedImageIndex}
          total={galleryImages.length}
          onClose={handleCloseLightbox}
          onNavigate={(dir) =>
            setSelectedImageIndex(
              (selectedImageIndex +
                (dir === 'next' ? 1 : -1) +
                galleryImages.length) %
                galleryImages.length
            )
          }
        >
          <div
            key={selectedImageIndex}

            className="relative max-w-5xl min-w-0 w-full flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="max-w-full max-h-[max(5rem,calc(100dvh-11rem))] w-full min-h-0 flex items-center justify-center">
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
                alt={
                  galleryImages[selectedImageIndex].caption ||
                  galleryImages[selectedImageIndex].tag ||
                  'Ghatak Sports Academy India gallery photo'
                }
                loading="eager"
                maxRetries={3}
                telemetryContext="gallery-lightbox"
                imgClassName="object-contain rounded-lg shadow-2xl max-h-[max(5rem,calc(100dvh-11rem))]"
                renderError={(retry) => (
                  <div className="flex flex-col items-center justify-center gap-3 p-8 sm:p-12 bg-ink-elevated/60 border border-ink-line/50 rounded-md text-center max-w-md">
                    <div className="w-14 h-14 rounded-full bg-ember/15 flex items-center justify-center">
                      <ImageIcon className="w-7 h-7 text-ember" />
                    </div>
                    <h3 className="text-bone font-semibold text-lg">
                      We couldn't load this image
                    </h3>
                    <p className="text-bone/60 text-sm">
                      The image may be temporarily unavailable. Try again, skip
                      to the next photo, or close the viewer.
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
                          setSelectedImageIndex(
                            (selectedImageIndex + 1) % galleryImages.length
                          );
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
              <div className="mt-2 max-h-16 max-w-prose overflow-y-auto text-center text-sm text-bone [overflow-wrap:anywhere]">
                {galleryImages[selectedImageIndex].caption}
              </div>
            )}
          </div>
        </GalleryViewer>
      )}
    </section>
  );
}

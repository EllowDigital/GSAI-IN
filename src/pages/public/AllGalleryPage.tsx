import { GalleryViewer } from '@/components/modals/GalleryViewer';
import PublicPageIntro from '@/components/public/PublicPageIntro';
import React, { useState, useMemo, useDeferredValue } from 'react';

import { SmartImage } from '@/components/ui/smart-image';
import {
  Images,
  X,
  RefreshCw,
  AlertCircle,
  Search,
  Filter,
  Grid3X3,
  Grid2X2,
  Calendar,
  Tag,
  SortAsc,
  SortDesc,
} from 'lucide-react';
import { useGalleryQuery } from '@/hooks/usePublicContent';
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
  const query = useDeferredValue(searchTerm.trim().toLowerCase());
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest'>('newest');
  const [gridSize, setGridSize] = useState<'small' | 'large'>('large');

  const {
    data: allImages = [],
    isLoading: loading,
    error,
    refetch: refresh,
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
        !query ||
        img.caption?.toLowerCase().includes(query) ||
        img.tag?.toLowerCase().includes(query);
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
  }, [allImages, query, selectedTag, sortBy]);

  const openLightbox = (image: GalleryImage, index: number) => {
    setSelectedImage(image);
    setCurrentIndex(index);
  };

  const closeLightbox = () => {
    setSelectedImage(null);
  };

  const navigateImage = (direction: 'prev' | 'next') => {
    const newIndex =
      direction === 'next'
        ? (currentIndex + 1) % filteredImages.length
        : (currentIndex - 1 + filteredImages.length) % filteredImages.length;

    setCurrentIndex(newIndex);
    setSelectedImage(filteredImages[newIndex]);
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

      <div className="min-h-dvh bg-ink-deep text-bone">
        <PublicPageIntro
          eyebrow="Life at the academy"
          title="Academy"
          accent="Moments"
          description="Explore training sessions, competitions and achievements. Witness the journey of our academy community."
        />

        <section
          className="public-page-container mb-7"
          aria-label="Gallery filters"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto]">
            {/* Search */}
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-bone/65 group-focus-within:text-ember transition-colors" />
              <Input
                aria-label="Search gallery by caption or tag"
                type="search"
                placeholder="Search images"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-bone/5 border-bone/10 text-bone placeholder:text-bone/65 focus:border-ember/50 focus:ring-ember/20 h-11 transition-all"
              />
            </div>

            {/* Tag Filter */}
            <Select value={selectedTag} onValueChange={setSelectedTag}>
              <SelectTrigger
                aria-label="Filter by category"
                className="bg-bone/5 border-bone/10 text-bone h-11 focus:ring-ember/20 focus:border-ember/50"
              >
                <div className="flex items-center">
                  <Filter className="w-4 h-4 mr-2 text-bone/65" />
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
              onValueChange={(value: 'newest' | 'oldest') => setSortBy(value)}
            >
              <SelectTrigger
                aria-label="Sort photos"
                className="bg-bone/5 border-bone/10 text-bone h-11 focus:ring-ember/20 focus:border-ember/50"
              >
                <div className="flex items-center">
                  {sortBy === 'newest' ? (
                    <SortDesc className="w-4 h-4 mr-2 text-bone/65" />
                  ) : (
                    <SortAsc className="w-4 h-4 mr-2 text-bone/65" />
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
            <div className="flex rounded-lg bg-bone/5 border border-bone/10 p-0.5 min-h-12">
              <button
                aria-label="Large thumbnails"
                aria-pressed={gridSize === 'large'}
                onClick={() => setGridSize('large')}
                className={`min-h-11 min-w-12 flex-1 flex items-center justify-center rounded-md transition-colors duration-200 ${
                  gridSize === 'large'
                    ? 'bg-bone/10 text-ember shadow-sm'
                    : 'text-bone/65 hover:text-bone hover:bg-bone/5'
                }`}
              >
                <Grid2X2 className="w-4 h-4" />
              </button>
              <button
                aria-label="Small thumbnails"
                aria-pressed={gridSize === 'small'}
                onClick={() => setGridSize('small')}
                className={`min-h-11 min-w-12 flex-1 flex items-center justify-center rounded-md transition-colors duration-200 ${
                  gridSize === 'small'
                    ? 'bg-bone/10 text-ember shadow-sm'
                    : 'text-bone/65 hover:text-bone hover:bg-bone/5'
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
          <p className="mt-5 text-sm text-bone/70" role="status">
            {loading
              ? 'Loading photos…'
              : filteredImages.length +
                ' of ' +
                allImages.length +
                ' images · ' +
                uniqueTags.length +
                ' categories'}
          </p>
        </section>
        <section className="public-page-container pb-20">
          <div className="max-w-7xl mx-auto">
            {/* Error State */}
            {error && (
              <div className="mb-8 p-6 bg-ember/10 border border-ember/20 rounded-2xl">
                <div className="flex items-center gap-4 text-ember">
                  <AlertCircle className="w-6 h-6 flex-shrink-0" />
                  <div className="flex-1">
                    <p className="font-bold text-base md:text-lg">
                      Failed to load gallery images
                    </p>
                    <p className="text-sm text-ember mt-1">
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
              </div>
            )}

            {/* Loading State */}
            {loading ? (
              <div
                aria-hidden="true"
                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                {Array.from({ length: 6 }, (_, i) => (
                  <div
                    key={i}
                    className="aspect-[4/3] animate-pulse rounded-2xl bg-ink-elevated"
                  />
                ))}
              </div>
            ) : error && !allImages.length ? null : filteredImages.length ===
              0 ? (
              <div className="text-center py-20 md:py-32 px-4">
                <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-bone/5 flex items-center justify-center">
                  <Images className="w-10 h-10 text-bone/65" />
                </div>
                <h2 className="text-2xl md:text-3xl font-bold text-bone mb-4">
                  {searchTerm || selectedTag !== 'all'
                    ? 'No Results Found'
                    : 'No Images Yet'}
                </h2>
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
                    variant="ghost"
                    className="gs-btn-ghost hover:bg-bone/10 hover:text-bone"
                  >
                    Clear Filters
                  </Button>
                )}
              </div>
            ) : (
              <div
                className={`grid gap-4 md:gap-6 ${
                  gridSize === 'large'
                    ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                    : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5'
                }`}
              >
                {filteredImages.map((img, index) => (
                  <div
                    key={img.id}

                    className="group relative overflow-hidden rounded-xl md:rounded-2xl bg-ink border border-bone/5 transition-colors hover:border-ember/50"
                  >
                    <div
                      className={`relative overflow-hidden bg-bone/5 ${
                        gridSize === 'large' ? 'aspect-[4/3]' : 'aspect-square'
                      }`}
                    >
                      <SmartImage
                        src={img.image_url}
                        srcSetWidths={
                          gridSize === 'large'
                            ? [400, 800, 1200]
                            : [240, 480, 700]
                        }
                        transform={{
                          width: gridSize === 'large' ? 1200 : 700,
                          height: gridSize === 'large' ? 900 : 700,
                          quality: 72,
                          format: 'webp',
                          resize: 'cover',
                        }}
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
                        imgClassName="object-cover transition-transform duration-700 group-hover:scale-[1.035]"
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

                    <button
                      type="button"
                      aria-label={
                        'View photo ' +
                        (index + 1) +
                        (img.caption ? ' — ' + img.caption : '')
                      }
                      className="absolute inset-0 size-full rounded-xl focus-visible:outline-offset-[-4px]"
                      onClick={() => openLightbox(img, index)}
                    />
                    {img.created_at && (
                      <div className="pointer-events-none absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <div className="bg-ink-deep/60 backdrop-blur-sm text-bone/75 text-xs px-2.5 py-1 rounded-full flex items-center border border-bone/10">
                          <Calendar className="w-3 h-3 mr-1.5 text-ember" />
                          {new Date(img.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Lightbox Modal */}
        {selectedImage && (
          <GalleryViewer
            index={currentIndex}
            total={filteredImages.length}
            onClose={closeLightbox}
            onNavigate={navigateImage}
          >
            {/* Image Container */}
            <div
              className="mx-auto min-w-0 max-w-6xl"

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
                className="mx-auto max-w-full max-h-[max(5rem,calc(100dvh-12rem))] object-contain rounded-xl md:rounded-2xl shadow-2xl shadow-ink-deep/50 border border-bone/10"
                decoding="async"
              />

              {/* Image Info Overlay */}
              {(selectedImage.caption || selectedImage.tag) && (
                <div className="mt-2 max-h-20 overflow-auto px-2 [overflow-wrap:anywhere]">
                  {selectedImage.caption && (
                    <p className="text-bone text-sm sm:text-base font-medium leading-relaxed mb-1">
                      {selectedImage.caption}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 text-bone/75 text-xs md:text-sm">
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
            </div>
          </GalleryViewer>
        )}
      </div>
    </>
  );
}

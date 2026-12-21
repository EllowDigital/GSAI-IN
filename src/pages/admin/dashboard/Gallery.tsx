import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Upload,
  Trash2,
  CheckSquare,
  Loader2,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import {
  PublishingStatus,
  PublishingTools,
} from '@/components/admin/PublishingTools';
import { useAdminCreateAction } from '@/hooks/useAdminCreateAction';
import GalleryUploadDrawer from './GalleryUploadDrawer';
import { exportGalleryToCsv } from '@/utils/exportToCsv';
import { Tables } from '@/services/supabase/types';
import RefreshButton from '@/components/admin/RefreshButton';
import { toast } from '@/hooks/useToast';
import { usePersistentState } from '@/hooks/usePersistentState';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';

type GalleryImage = Tables<'gallery_images'>;

export default function Gallery() {
  const [uploadDrawerOpen, setUploadDrawerOpen] = useState(false);
  useAdminCreateAction(() => setUploadDrawerOpen(true));
  const [filtersOpen, setFiltersOpen] = useState(false);
  const resultsRef = React.useRef<HTMLDivElement>(null);
  const [viewMode, setViewMode] = usePersistentState<'cards' | 'table'>(
    'admin:layout:view-mode',
    'cards',
    ['cards', 'table']
  );
  const [tagFilter, setTagFilter] = useState('');
  const [selectedImages, setSelectedImages] = useState<Set<string>>(new Set());
  const [requestedPage, setPage] = useState(1);
  const [previewImage, setPreviewImage] = useState<GalleryImage | null>(null);
  const [query, setQuery] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const IMAGES_PER_PAGE = 20;
  const queryClient = useQueryClient();

  const {
    data: images = [],
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery<GalleryImage[]>({
    queryKey: ['gallery_images'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('gallery_images')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as GalleryImage[];
    },
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 60,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    placeholderData: (previousData) => previousData,
  });

  useEffect(() => {
    const channel = supabase
      .channel('gallery-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'gallery_images' },
        () => queryClient.invalidateQueries({ queryKey: ['gallery_images'] })
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const [deleteTargets, setDeleteTargets] = useState<string[]>([]);
  const deleteMutation = useMutation({
    mutationFn: async (ids: string[]) => {
      const { error } = await supabase
        .from('gallery_images')
        .delete()
        .in('id', ids);
      if (error) throw error;
    },
    onSuccess: (_, ids) => {
      queryClient.invalidateQueries({ queryKey: ['gallery_images'] });
      toast({
        title: 'Deleted',
        description:
          ids.length === 1
            ? 'Image removed from the gallery.'
            : 'Selected images removed from the gallery.',
      });
      setSelectedImages((prev) => {
        const next = new Set(prev);
        ids.forEach((id) => next.delete(id));
        return next;
      });
      setDeleteTargets([]);
    },
    onError: (error: Error) => {
      toast({
        title: 'Could not delete images',
        description:
          mapSupabaseErrorToFriendly(error)?.message || error.message,
        variant: 'error',
      });
    },
  });

  const filteredImages = useMemo(() => {
    const term = query.trim().toLowerCase();
    const tag = tagFilter.trim().toLowerCase();
    const fromDate = dateFrom ? new Date(dateFrom + 'T00:00:00') : null;
    const toDate = dateTo ? new Date(dateTo + 'T23:59:59.999') : null;
    return images.filter((img) => {
      if (
        term &&
        ![img.caption, img.tag].some((value) =>
          value?.toLowerCase().includes(term)
        )
      )
        return false;
      if (tag && !img.tag?.toLowerCase().includes(tag)) return false;
      if (!fromDate && !toDate) return true;
      const created = new Date(img.created_at || '');
      return (
        (!fromDate || created >= fromDate) && (!toDate || created <= toDate)
      );
    });
  }, [images, query, tagFilter, dateFrom, dateTo]);

  const activeFilters = [tagFilter, dateFrom, dateTo].filter(Boolean).length;
  const filtered = Boolean(query || activeFilters);
  const resetFilters = () => {
    setPage(1);
    setQuery('');
    setTagFilter('');
    setDateFrom('');
    setDateTo('');
  };
  const totalPages = Math.ceil(filteredImages.length / IMAGES_PER_PAGE);
  const page = Math.min(requestedPage, Math.max(totalPages, 1));
  const changePage = (value: number) => {
    setPage(value);
    resultsRef.current?.scrollIntoView({ block: 'start' });
    resultsRef.current?.focus({ preventScroll: true });
  };
  const paginatedImages = useMemo(
    () =>
      filteredImages.slice(
        (page - 1) * IMAGES_PER_PAGE,
        page * IMAGES_PER_PAGE
      ),
    [filteredImages, page]
  );

  const totalTagged = images.filter((img) => !!img.tag).length;
  const selected = filteredImages.filter((image) =>
    selectedImages.has(image.id)
  );
  const pageSelected =
    paginatedImages.length > 0 &&
    paginatedImages.every((img) => selectedImages.has(img.id));
  const tags = Array.from(
    new Set(images.flatMap((image) => (image.tag ? [image.tag] : [])))
  ).sort();

  const toggleSelect = (id: string) => {
    setSelectedImages((prev) => {
      const newSet = new Set(prev);
      newSet.has(id) ? newSet.delete(id) : newSet.add(id);
      return newSet;
    });
  };

  const toggleSelectAllOnPage = () => {
    setSelectedImages((prev) => {
      const next = new Set(prev);
      const allSelected = paginatedImages.every((img) => next.has(img.id));

      paginatedImages.forEach((img) => {
        if (allSelected) {
          next.delete(img.id);
        } else {
          next.add(img.id);
        }
      });

      return next;
    });
  };

  const selectionControl = (image: GalleryImage) => (
    <label className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-card/95">
      <input
        type="checkbox"
        className="h-5 w-5 accent-primary"
        checked={selectedImages.has(image.id)}
        onChange={() => toggleSelect(image.id)}
        aria-label={'Select ' + (image.caption || 'image')}
      />
    </label>
  );
  const imageActions = (image: GalleryImage) => (
    <div className="flex gap-2">
      <Button
        variant="outline"
        className="flex-1 px-3"
        onClick={() => setPreviewImage(image)}
      >
        Preview
      </Button>
      <Button
        variant="outline"
        size="icon"
        className="text-red-700 hover:bg-red-50 hover:text-red-800"
        aria-label={'Delete ' + (image.caption || 'image')}
        onClick={() => setDeleteTargets([image.id])}
        disabled={deleteMutation.isPending}
      >
        <Trash2 />
      </Button>
    </div>
  );
  const metadata = (image: GalleryImage) => (
    <div className="min-w-0 flex-1 space-y-1">
      <p className="truncate text-sm font-semibold">
        {image.caption || 'Untitled image'}
      </p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {image.tag ? (
          <Badge variant="outline" className="max-w-full">
            <span className="truncate">#{image.tag}</span>
          </Badge>
        ) : (
          'No tag'
        )}
        {image.created_at && (
          <span>{new Date(image.created_at).toLocaleDateString()}</span>
        )}
      </div>
    </div>
  );
  const previewIndex = paginatedImages.findIndex(
    (image) => image.id === previewImage?.id
  );

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Gallery"
        description="Upload, preview and organise academy photos."
        actions={
          <>
            <RefreshButton
              showText={false}
              isLoading={isFetching}
              onRefresh={async () => {
                await refetch({ throwOnError: true });
              }}
            />
            <Button onClick={() => setUploadDrawerOpen(true)}>
              <Upload /> Upload image
            </Button>
          </>
        }
      />
      <PublishingTools
        search={query}
        onSearch={(value) => {
          setQuery(value);
          setPage(1);
        }}
        placeholder="Search captions or tags"
        count={filteredImages.length}
        total={images.length}
        noun={images.length === 1 ? 'image' : 'images'}
        onReset={filtered ? resetFilters : undefined}
        summary={<span>{totalTagged} tagged</span>}
        layout={{
          view: viewMode,
          onChange: setViewMode,
          onExport: () => exportGalleryToCsv(filteredImages),
        }}
      >
        <Button
          variant="outline"
          aria-expanded={filtersOpen}
          aria-controls="gallery-filters"
          onClick={() => setFiltersOpen(!filtersOpen)}
          className="max-sm:w-full aria-expanded:bg-primary/10 aria-expanded:text-primary"
        >
          <SlidersHorizontal /> Filters{' '}
          {activeFilters > 0 && '(' + activeFilters + ')'}
        </Button>
      </PublishingTools>
      <div id="gallery-filters" hidden={!filtersOpen}>
        <div className="admin-panel grid gap-3 p-4 sm:grid-cols-3">
          <label className="min-w-0 space-y-1 text-sm font-medium">
            <span>Tag</span>
            <Input
              list="gallery-tags"
              placeholder="Any tag"
              value={tagFilter}
              onChange={(e) => {
                setTagFilter(e.target.value);
                setPage(1);
              }}
            />
            <datalist id="gallery-tags">
              {tags.map((tag) => (
                <option key={tag} value={tag} />
              ))}
            </datalist>
          </label>
          <label className="min-w-0 space-y-1 text-sm font-medium">
            <span>Uploaded from</span>
            <Input
              type="date"
              className="min-w-0"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label className="min-w-0 space-y-1 text-sm font-medium">
            <span>Uploaded to</span>
            <Input
              type="date"
              className="min-w-0"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />
          </label>
        </div>
      </div>
      <div
        className="scroll-mt-3 space-y-3 focus:outline-none"
        ref={resultsRef}
        tabIndex={-1}
      >
        {paginatedImages.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={toggleSelectAllOnPage}
              className="px-3"
              aria-pressed={pageSelected}
            >
              <CheckSquare />
              {pageSelected ? 'Deselect page' : 'Select page'}
            </Button>
            {selectedImages.size > 0 && (
              <Button
                variant="ghost"
                onClick={() => setSelectedImages(new Set())}
                className="px-2"
              >
                Clear selection
              </Button>
            )}
            {selected.length > 0 && (
              <Button
                variant="destructive"
                onClick={() => setDeleteTargets(selected.map((img) => img.id))}
                disabled={deleteMutation.isPending}
                className="sm:ml-auto"
              >
                <Trash2 />
                Delete selected ({selected.length})
              </Button>
            )}
          </div>
        )}
        <PublishingStatus
          loading={isLoading}
          error={error}
          retry={() => refetch()}
          empty={!filteredImages.length}
          filtered={filtered}
          noun="images"
        />
        {paginatedImages.length > 0 &&
          (viewMode === 'cards' ? (
            <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,15rem),1fr))]">
              {paginatedImages.map((image) => (
                <Card
                  key={image.id}
                  className="min-w-0 overflow-hidden shadow-sm data-[selected=true]:ring-2 data-[selected=true]:ring-primary"
                  data-selected={selectedImages.has(image.id)}
                >
                  <CardContent className="p-0">
                    <div className="relative">
                      <button
                        type="button"
                        className="block w-full"
                        onClick={() => setPreviewImage(image)}
                      >
                        <img
                          src={image.image_url}
                          alt={image.caption || 'View image'}
                          loading="lazy"
                          className="aspect-[3/2] w-full bg-muted object-cover"
                        />
                      </button>
                      <div className="absolute left-2 top-2">
                        {selectionControl(image)}
                      </div>
                    </div>
                    <div className="space-y-3 p-3">
                      {metadata(image)}
                      {imageActions(image)}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="admin-panel overflow-hidden">
              <table className="w-full table-fixed text-left text-sm max-sm:block">
                <thead className="bg-muted/60 text-muted-foreground max-sm:sr-only">
                  <tr>
                    <th className="w-16 px-3 py-4 font-medium">Select</th>
                    <th className="px-3 font-medium">Image</th>
                    <th className="w-48 px-4 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y max-sm:block">
                  {paginatedImages.map((image) => (
                    <tr
                      key={image.id}
                      data-selected={selectedImages.has(image.id)}
                      className="data-[selected=true]:bg-primary/5 max-sm:grid max-sm:grid-cols-[auto_minmax(0,1fr)] max-sm:items-center max-sm:gap-2 max-sm:p-3"
                    >
                      <td className="sm:px-3">{selectionControl(image)}</td>
                      <td className="min-w-0 sm:p-3">
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            className="shrink-0"
                            onClick={() => setPreviewImage(image)}
                          >
                            <img
                              src={image.image_url}
                              alt={image.caption || 'Preview image'}
                              className="h-12 w-12 rounded-lg object-cover sm:w-20"
                              loading="lazy"
                            />
                          </button>
                          {metadata(image)}
                        </div>
                      </td>
                      <td className="col-span-2 sm:px-4">
                        {imageActions(image)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        {totalPages > 1 && (
          <nav
            aria-label="Gallery pagination"
            className="flex flex-wrap items-center justify-center gap-3"
          >
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous page"
              onClick={() => changePage(page - 1)}
              disabled={page <= 1}
            >
              <ChevronLeft />
            </Button>
            <select
              aria-label="Gallery page"
              className="h-10 rounded-lg border bg-card px-3 text-sm"
              value={page}
              onChange={(event) => changePage(Number(event.target.value))}
            >
              {Array.from({ length: totalPages }, (_, i) => (
                <option key={i} value={i + 1}>
                  Page {i + 1} of {totalPages}
                </option>
              ))}
            </select>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next page"
              onClick={() => changePage(page + 1)}
              disabled={page === totalPages}
            >
              <ChevronRight />
            </Button>
          </nav>
        )}
      </div>
      <GalleryUploadDrawer
        open={uploadDrawerOpen}
        onClose={() => setUploadDrawerOpen(false)}
      />
      <Dialog
        open={!!deleteTargets.length}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeleteTargets([]);
        }}
      >
        <DialogContent className="max-h-[90dvh] w-[94vw] overflow-y-auto rounded-xl">
          <DialogHeader>
            <DialogTitle>
              Delete{' '}
              {deleteTargets.length === 1
                ? 'image'
                : deleteTargets.length + ' images'}
              ?
            </DialogTitle>
            <DialogDescription>
              These photos will be removed from the gallery. This action cannot
              be undone.
            </DialogDescription>
          </DialogHeader>
          <div className="flex max-h-[35dvh] flex-wrap gap-2 overflow-y-auto">
            {images
              .filter((image) => deleteTargets.includes(image.id))
              .map((image) => (
                <img
                  src={image.image_url}
                  alt={image.caption || 'Selected image'}
                  key={image.id}
                  className="h-14 w-14 rounded-md object-cover"
                  loading="lazy"
                />
              ))}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="outline"
              disabled={deleteMutation.isPending}
              onClick={() => setDeleteTargets([])}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate(deleteTargets)}
            >
              {deleteMutation.isPending && <Loader2 className="animate-spin" />}
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!previewImage}
        onOpenChange={(open) => {
          if (!open) setPreviewImage(null);
        }}
      >
        {previewImage && (
          <DialogContent className="max-h-[95dvh] w-[94vw] max-w-3xl overflow-y-auto rounded-xl p-4 sm:p-6">
            <DialogHeader className="pr-7 text-left">
              <DialogTitle>Image preview</DialogTitle>
              <DialogDescription className="[overflow-wrap:anywhere]">
                {previewImage.caption || 'Untitled image'}{' '}
                {previewImage.tag && '#' + previewImage.tag}
              </DialogDescription>
            </DialogHeader>
            <img
              className="max-h-[65dvh] w-full rounded-lg bg-muted object-contain"
              src={previewImage.image_url}
              alt={previewImage.caption || 'Gallery preview'}
            />
            {previewIndex >= 0 && paginatedImages.length > 1 && (
              <div className="flex items-center justify-between gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Previous image"
                  disabled={previewIndex === 0}
                  onClick={() =>
                    setPreviewImage(paginatedImages[previewIndex - 1])
                  }
                >
                  <ChevronLeft />
                </Button>
                <span
                  className="text-sm text-muted-foreground"
                  aria-live="polite"
                >
                  {previewIndex + 1} of {paginatedImages.length} on page
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Next image"
                  disabled={previewIndex >= paginatedImages.length - 1}
                  onClick={() =>
                    setPreviewImage(paginatedImages[previewIndex + 1])
                  }
                >
                  <ChevronRight />
                </Button>
              </div>
            )}
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}

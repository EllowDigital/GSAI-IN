import React, { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, CalendarDays } from 'lucide-react';
import { AdminPageHeader } from './AdminPageHeader';
import {
  ArticleActions,
  PublishingStatus,
  PublishingTools,
} from './PublishingTools';
import { useAdminCreateAction } from '@/hooks/useAdminCreateAction';
import NewsEditorModal from './NewsEditorModal';
import NewsDeleteDialog from './NewsDeleteDialog';
import { exportNewsToCsv } from '@/utils/exportToCsv';
import { Tables } from '@/services/supabase/types';
import RefreshButton from './RefreshButton';
import { toast } from '@/hooks/useToast';
import { useNewsQuery } from '@/hooks/useEnhancedQuery';
import { handleSupabaseError } from '@/utils/errorHandling';
import { supabase } from '@/services/supabase/client';
import { usePersistentState } from '@/hooks/usePersistentState';

type NewsRow = Tables<'news'>;

export default function NewsManager() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingNews, setEditingNews] = useState<NewsRow | null>(null);
  const [deleteNewsId, setDeleteNewsId] = useState<string | null>(null);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());
  const openCreate = () => {
    setEditingNews(null);
    setModalOpen(true);
  };
  useAdminCreateAction(openCreate);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'Published' | 'Draft'
  >('all');
  const [viewMode, setViewMode] = usePersistentState<'cards' | 'table'>(
    'admin:layout:view-mode',
    'cards',
    ['cards', 'table']
  );

  const queryClient = useQueryClient();

  // Enhanced data fetching
  const {
    data: news = [],
    isLoading,
    error,
    refetch,
    isFetching,
  } = useNewsQuery();

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('news').delete().eq('id', id);
      if (error) throw error;
    },
    onMutate: (id) => {
      setDeletingIds((prev) => new Set(prev).add(id));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['news'] });
      toast({
        title: 'Success',
        description: 'News deleted successfully',
      });
    },
    onError: (error: any) => {
      const appError = handleSupabaseError(error);
      toast({
        title: 'Error',
        description: appError.message,
        variant: 'error',
      });
    },
    onSettled: (_, __, id) => {
      setDeletingIds((prev) => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
    },
  });

  const handleEdit = (newsItem: NewsRow) => {
    setEditingNews(newsItem);
    setModalOpen(true);
  };

  const handleDelete = (id: string) => {
    setDeleteNewsId(id);
  };

  const confirmDelete = () => {
    if (deleteNewsId) {
      deleteMutation.mutate(deleteNewsId);
      setDeleteNewsId(null);
    }
  };

  const handleModalClose = () => {
    setModalOpen(false);
    setEditingNews(null);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const isDeleting = (id: string) => deletingIds.has(id);

  const filteredNews = useMemo(() => {
    return news.filter((item) => {
      const searchable =
        `${item.title || ''} ${item.short_description || ''}`.toLowerCase();
      const matchesSearch = searchQuery.trim()
        ? searchable.includes(searchQuery.toLowerCase().trim())
        : true;
      const matchesStatus =
        statusFilter === 'all' ? true : item.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [news, searchQuery, statusFilter]);

  const publishedCount = news.filter(
    (item) => item.status === 'Published'
  ).length;
  const draftCount = news.filter((item) => item.status === 'Draft').length;

  const filtered = !!searchQuery || statusFilter !== 'all';

  const renderStatus = (item: NewsRow) => (
    <Badge
      variant="outline"
      className={
        item.status === 'Published'
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
          : 'border-amber-200 bg-amber-50 text-amber-800'
      }
    >
      {item.status}
    </Badge>
  );
  const renderActions = (item: NewsRow) => (
    <ArticleActions
      title={item.title}
      onEdit={() => handleEdit(item)}
      onDelete={() => handleDelete(item.id)}
      deleting={isDeleting(item.id)}
    />
  );

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="News"
        description="Manage drafts and publish academy updates."
        actions={
          <>
            <RefreshButton
              showText={false}
              isLoading={isFetching}
              onRefresh={async () => {
                const result = await refetch();
                if (result.error) throw result.error;
              }}
            />
            <Button onClick={openCreate}>
              <Plus /> New article
            </Button>
          </>
        }
      />
      <PublishingTools
        search={searchQuery}
        onSearch={setSearchQuery}
        placeholder="Search headlines or summaries"
        count={filteredNews.length}
        total={news.length}
        noun={news.length === 1 ? 'article' : 'articles'}
        onReset={
          filtered
            ? () => {
                setSearchQuery('');
                setStatusFilter('all');
              }
            : undefined
        }
        layout={{
          view: viewMode,
          onChange: setViewMode,
          onExport: () => exportNewsToCsv(filteredNews),
        }}
      >
        <select
          value={statusFilter}
          aria-label="Filter news by status"
          className="h-10 w-full rounded-lg border bg-card px-3 text-sm sm:w-auto"
          onChange={(e) =>
            setStatusFilter(e.target.value as typeof statusFilter)
          }
        >
          <option value="all">All statuses</option>
          <option value="Published">Published ({publishedCount})</option>
          <option value="Draft">Drafts ({draftCount})</option>
        </select>
      </PublishingTools>
      <PublishingStatus
        loading={isLoading}
        error={error}
        retry={() => refetch()}
        empty={!filteredNews.length}
        filtered={filtered}
        noun="news articles"
      />
      {filteredNews.length > 0 &&
        (viewMode === 'cards' ? (
          <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,17rem),1fr))]">
            {filteredNews.map((item) => (
              <Card key={item.id} className="min-w-0 overflow-hidden shadow-sm">
                <CardContent className="flex h-full flex-col p-0">
                  {item.image_url && (
                    <img
                      src={item.image_url}
                      alt=""
                      loading="lazy"
                      className="aspect-[2/1] w-full object-cover"
                    />
                  )}
                  <div className="flex flex-1 flex-col gap-2 p-4 [overflow-wrap:anywhere]">
                    <h2 className="line-clamp-2 font-semibold leading-snug">
                      {item.title}
                    </h2>
                    <p className="line-clamp-3 text-sm text-muted-foreground">
                      {item.short_description}
                    </p>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 py-2">
                      <span className="flex items-center gap-1 text-xs text-muted-foreground">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {formatDate(item.created_at)}
                      </span>
                      {renderStatus(item)}
                    </div>
                    {renderActions(item)}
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
                  <th className="p-4 font-medium">Article</th>
                  <th className="w-28 font-medium">Status</th>
                  <th className="w-32 font-medium">Created</th>
                  <th className="w-48 px-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y max-sm:block">
                {filteredNews.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-muted/20 max-sm:grid max-sm:grid-cols-2 max-sm:items-center max-sm:gap-2 max-sm:p-3"
                  >
                    <td className="col-span-2 min-w-0 sm:p-4">
                      <div className="flex items-center gap-3">
                        {item.image_url && (
                          <img
                            loading="lazy"
                            src={item.image_url}
                            alt=""
                            className="h-12 w-14 shrink-0 rounded-lg object-cover max-md:hidden"
                          />
                        )}
                        <div className="min-w-0 [overflow-wrap:anywhere]">
                          <p className="line-clamp-2 font-semibold">
                            {item.title}
                          </p>
                          <p className="line-clamp-1 text-muted-foreground">
                            {item.short_description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td>{renderStatus(item)}</td>
                    <td className="text-muted-foreground max-sm:text-right max-sm:text-xs">
                      {formatDate(item.created_at)}
                    </td>
                    <td className="col-span-2 sm:px-4">
                      {renderActions(item)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      <NewsEditorModal
        open={modalOpen}
        onOpenChange={handleModalClose}
        editingNews={editingNews}
      />

      <NewsDeleteDialog
        open={!!deleteNewsId}
        title={news.find((item) => item.id === deleteNewsId)?.title}
        onClose={() => setDeleteNewsId(null)}
        onConfirm={confirmDelete}
        isDeleting={deleteMutation.isPending}
      />
    </div>
  );
}

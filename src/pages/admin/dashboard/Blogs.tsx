import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/services/supabase/client';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/AdminPageHeader';
import {
  PublishingStatus,
  PublishingTools,
} from '@/components/admin/PublishingTools';
import { useAdminCreateAction } from '@/hooks/useAdminCreateAction';
import BlogDeleteConfirmationDialog from '@/components/admin/blogs/BlogDeleteConfirmationDialog';
import BlogEditorModal from '@/components/admin/BlogEditorModal';
import BlogsTable from '@/components/admin/blogs/BlogsTable';
import BlogsCards from '@/components/admin/blogs/BlogsCards';
import { exportBlogsToCsv } from '@/utils/exportToCsv';
import { Tables } from '@/services/supabase/types';
import RefreshButton from '@/components/admin/RefreshButton';
import { toast } from '@/hooks/useToast';
import { usePersistentState } from '@/hooks/usePersistentState';
import { mapSupabaseErrorToFriendly } from '@/utils/errorHandling';

type Blog = Tables<'blogs'>;

export default function Blogs() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBlog, setEditingBlog] = useState<Blog | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = usePersistentState<'cards' | 'table'>(
    'admin:layout:view-mode',
    'cards',
    ['cards', 'table']
  );
  const [deleteTarget, setDeleteTarget] = useState<Blog | null>(null);
  const [thisMonthOnly, setThisMonthOnly] = useState(false);
  const openCreate = () => {
    setEditingBlog(null);
    setModalOpen(true);
  };
  useAdminCreateAction(openCreate);

  const queryClient = useQueryClient();

  const {
    data: blogs = [],
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ['blogs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('blogs')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data || [];
    },
  });

  useEffect(() => {
    const channel = supabase
      .channel('blogs-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'blogs' },
        () => {
          queryClient.invalidateQueries({ queryKey: ['blogs'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('blogs').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blogs'] });
      toast({
        title: 'Success',
        description: 'Blog deleted successfully',
      });
    },
    onError: (error: any) => {
      const friendly = mapSupabaseErrorToFriendly(error);
      toast({
        title: 'Error',
        description: friendly?.message || error.message,
        variant: 'error',
      });
    },
  });

  const handleEdit = (blog: Blog) => {
    setEditingBlog(blog);
    setModalOpen(true);
  };

  const handleModalClose = () => {
    setModalOpen(false);
    setEditingBlog(null);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const publishedThisMonth = useMemo(() => {
    const now = new Date();
    return blogs.filter((blog) => {
      if (!blog.published_at) return false;
      const published = new Date(blog.published_at);
      return (
        published.getFullYear() === now.getFullYear() &&
        published.getMonth() === now.getMonth()
      );
    });
  }, [blogs]);
  const filteredBlogs = useMemo(() => {
    const source = thisMonthOnly ? publishedThisMonth : blogs;
    const term = searchQuery.trim().toLowerCase();
    return term
      ? source.filter((blog) =>
          [blog.title, blog.description, blog.content].some((field) =>
            field?.toLowerCase().includes(term)
          )
        )
      : source;
  }, [blogs, publishedThisMonth, searchQuery, thisMonthOnly]);

  const filtered = !!searchQuery || thisMonthOnly;
  const Results = viewMode === 'cards' ? BlogsCards : BlogsTable;

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Blog posts"
        description="Write and update stories for the academy website."
        actions={
          <>
            <RefreshButton
              showText={false}
              isLoading={isFetching}
              onRefresh={async () => {
                await refetch({ throwOnError: true });
              }}
            />
            <Button onClick={openCreate}>
              <Plus /> New post
            </Button>
          </>
        }
      />
      <PublishingTools
        search={searchQuery}
        onSearch={setSearchQuery}
        placeholder="Search titles, summaries or content"
        count={filteredBlogs.length}
        total={blogs.length}
        noun={blogs.length === 1 ? 'post' : 'posts'}
        onReset={
          filtered
            ? () => {
                setSearchQuery('');
                setThisMonthOnly(false);
              }
            : undefined
        }
        layout={{
          view: viewMode,
          onChange: setViewMode,
          onExport: () => exportBlogsToCsv(filteredBlogs),
        }}
      >
        <Button
          variant="outline"
          className="max-sm:w-full aria-pressed:bg-primary/10 aria-pressed:text-primary"
          aria-pressed={thisMonthOnly}
          onClick={() => setThisMonthOnly(!thisMonthOnly)}
        >
          This month{' '}
          <span className="tabular-nums">{publishedThisMonth.length}</span>
        </Button>
      </PublishingTools>
      <PublishingStatus
        loading={isLoading}
        error={error}
        retry={() => refetch()}
        empty={!filteredBlogs.length}
        filtered={filtered}
        noun="blog posts"
      />
      {filteredBlogs.length > 0 && (
        <Results
          blogs={filteredBlogs}
          onEdit={handleEdit}
          onDelete={(id) =>
            setDeleteTarget(blogs.find((blog) => blog.id === id) ?? null)
          }
          isDeleting={(id) =>
            deleteMutation.isPending && deleteMutation.variables === id
          }
          formatDate={formatDate}
        />
      )}
      <BlogEditorModal
        open={modalOpen}
        mode={editingBlog ? 'edit' : 'create'}
        blog={editingBlog ?? undefined}
        onClose={handleModalClose}
      />
      <BlogDeleteConfirmationDialog
        open={!!deleteTarget}
        title={deleteTarget?.title}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        onConfirm={() => {
          if (deleteTarget) deleteMutation.mutate(deleteTarget.id);
        }}
        isDeleting={deleteMutation.isPending}
      />
    </div>
  );
}

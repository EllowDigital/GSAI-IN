import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { publicBlog } from './usePublicContent';

export function useBlogPreview() {
  const [id, setId] = useState('');
  const navigate = useNavigate();
  // Only the currently selected post can open a preview, even on slow networks.
  const { data, isFetching, isError, isSuccess, refetch } = useQuery({
    ...publicBlog(id),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  useEffect(() => {
    if (id && !data && !isFetching && (isError || isSuccess)) {
      toast.error('Unable to open this article. Try again.');
    }
  }, [id, data, isError, isSuccess, isFetching]);

  return {
    selectedBlog: data ?? null,
    pendingId: !data && isFetching ? id : '',
    isModalOpen: !!id && !!data,
    handleReadMore: (next: string) => {
      if (next === id) void refetch();
      else setId(next);
    },
    handleCloseModal: () => setId(''),
    handleViewFullPage: (postId: string) => {
      setId('');
      navigate('/blog/' + postId);
    },
  };
}

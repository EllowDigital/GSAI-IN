import React from 'react';
import { ArticleActions } from '../PublishingTools';
import { Card, CardContent } from '@/components/ui/card';

import { Tables } from '@/services/supabase/types';

type Blog = Tables<'blogs'>;

interface BlogsCardsProps {
  blogs: Blog[];
  onEdit: (blog: Blog) => void;
  onDelete: (id: string) => void;
  isDeleting: (id: string) => boolean;
  formatDate: (date: string | null) => string;
}

export default function BlogsCards({
  blogs,
  onEdit,
  onDelete,
  isDeleting,
  formatDate,
}: BlogsCardsProps) {
  return (
    <div className="grid gap-4 [grid-template-columns:repeat(auto-fill,minmax(min(100%,17rem),1fr))]">
      {blogs.map((blog) => (
        <Card key={blog.id} className="min-w-0 overflow-hidden shadow-sm">
          <CardContent className="flex h-full flex-col p-0">
            {blog.image_url && (
              <img
                src={blog.image_url}
                alt=""
                loading="lazy"
                className="aspect-[2/1] w-full object-cover"
              />
            )}
            <div className="flex flex-1 flex-col gap-2 p-4 [overflow-wrap:anywhere]">
              <h2 className="line-clamp-2 font-semibold leading-snug">
                {blog.title}
              </h2>
              {blog.description && (
                <p className="line-clamp-3 text-sm text-muted-foreground">
                  {blog.description}
                </p>
              )}
              <dl className="mt-auto space-y-1 py-2 text-xs text-muted-foreground">
                <div className="flex flex-wrap justify-between gap-2">
                  <dt>Published</dt>
                  <dd>{formatDate(blog.published_at)}</dd>
                </div>
                <div className="flex flex-wrap justify-between gap-2">
                  <dt>Updated</dt>
                  <dd>{formatDate(blog.updated_at)}</dd>
                </div>
              </dl>
              <ArticleActions
                title={blog.title}
                onEdit={() => onEdit(blog)}
                onDelete={() => onDelete(blog.id)}
                deleting={isDeleting(blog.id)}
              />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

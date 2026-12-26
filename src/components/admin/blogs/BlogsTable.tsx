import React from 'react';
import { ArticleActions } from '../PublishingTools';
import type { Blog } from '../BlogEditorModal';

interface BlogsTableProps {
  blogs: Blog[];
  onEdit?: (blog: Blog) => void;
  onDelete?: (blogId: string) => void;
  isDeleting: (blogId: string) => boolean;
  formatDate: (date: string | null) => string;
}

export default function BlogsTable({
  blogs,
  onEdit,
  onDelete,
  isDeleting,
  formatDate,
}: BlogsTableProps) {
  return (
    <div className="admin-panel overflow-hidden">
      <table className="w-full table-fixed text-left text-sm max-sm:block">
        <thead className="bg-muted/60 text-muted-foreground max-sm:sr-only">
          <tr>
            <th className="p-4 font-medium">Post</th>
            <th className="w-32 font-medium">Published</th>
            {(onEdit || onDelete) && (
              <th className="w-48 px-4 text-right font-medium">Actions</th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y max-sm:block">
          {blogs.map((blog) => (
            <tr
              key={blog.id}
              className="hover:bg-muted/20 max-sm:grid max-sm:gap-2 max-sm:p-3"
            >
              <td className="min-w-0 sm:p-4">
                <div className="flex items-center gap-3">
                  {blog.image_url && (
                    <img
                      loading="lazy"
                      src={blog.image_url}
                      alt=""
                      className="h-12 w-14 shrink-0 rounded-lg object-cover"
                    />
                  )}
                  <div className="min-w-0 [overflow-wrap:anywhere]">
                    <p className="line-clamp-2 font-semibold">{blog.title}</p>
                    <p className="line-clamp-1 text-muted-foreground">
                      {blog.description}
                    </p>
                  </div>
                </div>
              </td>
              <td className="text-muted-foreground max-sm:text-xs">
                <span className="sm:hidden">Published </span>
                {formatDate(blog.published_at)}
              </td>
              {(onEdit || onDelete) && (
                <td className="sm:px-4">
                  <ArticleActions
                    title={blog.title}
                    onEdit={onEdit && (() => onEdit(blog))}
                    onDelete={onDelete && (() => onDelete(blog.id))}
                    deleting={isDeleting(blog.id)}
                  />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

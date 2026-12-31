import { publicDate } from '@/utils/publicDate';
import { SmartImage } from '@/components/ui/smart-image';
import React from 'react';
import { X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerClose,
  DrawerTitle,
} from '@/components/ui/drawer';
import { useIsMobile } from '@/hooks/useMobile';
import { Button } from '@/components/ui/button';
import { sanitizeHtmlForClient } from '@/utils/browserSanitizeHtml';

interface BlogPost {
  id: string;
  title: string;
  description: string | null;
  content: string;
  image_url: string | null;
  published_at: string | null;
}

interface BlogPostModalProps {
  post: BlogPost | null;
  isOpen: boolean;
  onClose: () => void;
  onViewFullPage: (id: string) => void;
}

export function BlogPostModal({
  post,
  isOpen,
  onClose,
  onViewFullPage,
}: BlogPostModalProps) {
  const isMobile = useIsMobile();
  // Sanitize blog content to prevent XSS attacks
  const sanitizedContent = post
    ? sanitizeHtmlForClient(post.content, {
        allowedTags: [
          'p',
          'br',
          'strong',
          'em',
          'u',
          'h1',
          'h2',
          'h3',
          'h4',
          'h5',
          'h6',
          'ul',
          'ol',
          'li',
          'a',
          'img',
          'blockquote',
          'pre',
          'code',
          'span',
          'div',
        ],
        allowedAttributes: {
          a: ['href', 'title', 'target', 'rel', 'class'],
          img: ['src', 'alt', 'title', 'class'],
          '*': ['class'],
        },
      })
    : '';

  if (!post) return null;

  const content = (
    <div className="space-y-6">
      {post.image_url && (
        <div className="aspect-video w-full overflow-hidden rounded-2xl border border-bone/10">
          <SmartImage
            src={post.image_url}
            alt={post.title}
            imgClassName="object-cover"
            loading="eager"
            sizes="(min-width: 1000px) 900px, 94vw"
          />
        </div>
      )}

      <div className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-bone mb-2">{post.title}</h2>
          {post.published_at && (
            <p className="text-sm text-bone/70">
              Published on {publicDate(post.published_at)}
            </p>
          )}
        </div>

        {post.description && (
          <div className="p-4 bg-bone/5 rounded-2xl border-l-4 border-ember">
            <p className="text-bone/80 font-medium">{post.description}</p>
          </div>
        )}

        <div className="prose prose-sm max-w-none prose-invert">
          <div
            className="text-bone/80 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: sanitizedContent }}
          />
        </div>

        <div className="pt-4 border-t border-bone/10">
          <Button
            onClick={() => onViewFullPage(post.id)}
            className="w-full sm:w-auto h-auto whitespace-normal min-h-12 rounded-full bg-ember px-5 text-ember-foreground border-0 hover:bg-ember-strong"
          >
            View Full Article
          </Button>
        </div>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={isOpen} onOpenChange={onClose}>
        <DrawerContent
          aria-describedby={undefined}
          className="max-h-[90dvh] bg-ink border-bone/10 text-bone"
        >
          <DrawerHeader className="text-left">
            <DrawerTitle className="sr-only">{post.title}</DrawerTitle>
            <DrawerClose
              aria-label="Close"
              className="absolute right-2 top-1 grid size-11 place-items-center rounded-full text-bone/80 hover:bg-bone/10 hover:text-bone focus-visible:ring-2 focus-visible:ring-ember"
            >
              <X className="h-4 w-4" />
            </DrawerClose>
          </DrawerHeader>
          <div className="min-h-0 px-4 pb-5 overflow-y-auto overscroll-contain">
            {content}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl pt-12 overflow-y-auto bg-ink border-bone/10 text-bone">
        <DialogHeader className="sr-only">
          <DialogTitle>{post.title}</DialogTitle>
          <DialogDescription>
            {post.description || 'Blog article preview'}{' '}
            {post.published_at &&
              `Published on ${publicDate(post.published_at)}.`}
          </DialogDescription>
        </DialogHeader>
        {content}
      </DialogContent>
    </Dialog>
  );
}

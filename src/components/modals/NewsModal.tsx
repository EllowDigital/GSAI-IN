import { publicDate } from '@/utils/publicDate';
import { SmartImage } from '@/components/ui/smart-image';
import React from 'react';
import { X, Calendar } from 'lucide-react';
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
import { Badge } from '@/components/ui/badge';

interface NewsItem {
  id: string;
  title: string;
  short_description: string | null;
  date: string;
  image_url: string | null;
  status: string | null;
  created_by: string | null;
}

interface NewsModalProps {
  news: NewsItem | null;
  isOpen: boolean;
  onClose: () => void;
  onViewFullPage: (id: string) => void;
}

export function NewsModal({
  news,
  isOpen,
  onClose,
  onViewFullPage,
}: NewsModalProps) {
  const isMobile = useIsMobile();

  if (!news) return null;

  const content = (
    <div className="space-y-6">
      {news.image_url && (
        <div className="aspect-video w-full overflow-hidden rounded-2xl border border-bone/10">
          <SmartImage
            src={news.image_url}
            alt={news.title}
            imgClassName="object-cover"
            loading="eager"
            sizes="(min-width: 1000px) 900px, 94vw"
          />
        </div>
      )}

      <div className="space-y-4">
        <div>
          <div className="flex items-start flex-wrap justify-between gap-3 mb-3">
            <h2 className="text-2xl font-bold text-bone">{news.title}</h2>
            {news.status && (
              <Badge
                variant={news.status === 'published' ? 'default' : 'secondary'}
                className="max-w-full whitespace-normal bg-ember/10 text-ember border-ember/20"
              >
                {news.status}
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-2 text-bone/70">
            <Calendar className="h-4 w-4 text-ember" />
            <span className="text-sm">{publicDate(news.date)}</span>
          </div>
        </div>

        {news.short_description && (
          <div className="p-4 bg-bone/5 rounded-2xl border-l-4 border-ember">
            <p className="text-bone/80 leading-relaxed">
              {news.short_description}
            </p>
          </div>
        )}

        <div className="p-4 bg-ember/5 rounded-2xl border border-ember/25">
          <p className="text-sm text-bone/75">
            <strong>Stay Updated:</strong> Follow our latest news and
            announcements to never miss important updates from Ghatak Sports
            Academy India.
          </p>
        </div>

        {news.created_by && (
          <div className="text-xs text-bone/65">
            Published by: {news.created_by}
          </div>
        )}

        <div className="pt-4 border-t border-bone/10">
          <Button
            onClick={() => onViewFullPage(news.id)}
            className="w-full sm:w-auto h-auto whitespace-normal min-h-12 rounded-full bg-ember px-5 text-ember-foreground border-0 hover:bg-ember-strong"
          >
            View Full News Article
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
            <DrawerTitle className="sr-only">{news.title}</DrawerTitle>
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
          <DialogTitle>{news.title}</DialogTitle>
          <DialogDescription>
            Published on {publicDate(news.date)}.{' '}
            {news.short_description || 'Academy news preview.'}
          </DialogDescription>
        </DialogHeader>
        {content}
      </DialogContent>
    </Dialog>
  );
}

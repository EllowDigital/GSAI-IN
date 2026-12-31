import { useRef } from 'react';
import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';

type Props = {
  children: ReactNode;
  index: number;
  total: number;
  onClose: () => void;
  onNavigate: (direction: 'prev' | 'next') => void;
};
export function GalleryViewer({
  children,
  index,
  total,
  onClose,
  onNavigate,
}: Props) {
  const opener = useRef(document.activeElement);
  const control =
    'grid size-11 place-items-center rounded-full border border-white/20 bg-white/10 hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-ember';
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        data-surface="viewer"
        onCloseAutoFocus={(event) => {
          if (
            opener.current instanceof HTMLElement &&
            opener.current.isConnected
          ) {
            event.preventDefault();
            opener.current.focus({ preventScroll: true });
          }
        }}
        aria-describedby={undefined}
        className="h-dvh max-w-none grid-rows-[minmax(0,1fr)_auto] gap-2 overflow-hidden rounded-none border-none bg-ink-deep/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(3rem,env(safe-area-inset-top))] text-bone [&>button]:right-3 [&>button]:top-[max(0.25rem,env(safe-area-inset-top))] [&>button]:bg-white/10 [&>button]:opacity-100"
        onKeyDown={(e) => {
          if (total > 1 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
            e.preventDefault();
            onNavigate(e.key === 'ArrowRight' ? 'next' : 'prev');
          }
        }}
      >
        <DialogTitle className="sr-only">Gallery viewer</DialogTitle>
        <div
          className="grid min-h-0 min-w-0 place-items-center overflow-auto overscroll-contain"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          {children}
        </div>
        <div className="flex items-center justify-center gap-5">
          {total > 1 && (
            <button
              type="button"
              aria-label="Previous image"
              className={control}
              onClick={() => onNavigate('prev')}
            >
              <ChevronLeft />
            </button>
          )}
          <span
            aria-live="polite"
            aria-atomic="true"
            className="min-w-16 text-center text-sm font-medium tabular-nums"
          >
            {index + 1} / {total}
          </span>
          {total > 1 && (
            <button
              type="button"
              aria-label="Next image"
              className={control}
              onClick={() => onNavigate('next')}
            >
              <ChevronRight />
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
